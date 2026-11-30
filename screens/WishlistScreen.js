import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import { useAuth } from "../src/state/AuthContext";
import HeaderBand from "../components/HeaderBand";
import { useWishlist } from "../state/wishlistStore";
import { prettyRetailer } from "../src/utils/retailer";

const { width: W } = Dimensions.get("window");

// Brand-specific product images (same as ChatAssistantScreen)
const BRAND_IMAGES = {
  // Available brand images (alphabetically sorted)
  acer: require("../assets/products/acer.png"),
  apple: require("../assets/products/apple.png"),
  asus: require("../assets/products/asus.png"),
  dell: require("../assets/products/dell.png"),
  hisense: require("../assets/products/hisense.png"),
  honor: require("../assets/products/honor.png"),
  hp: require("../assets/products/hp.png"),
  huawei: require("../assets/products/huawei.png"),
  lenovo: require("../assets/products/lenovo.png"),
  msi: require("../assets/products/msi.png"),
  nokia: require("../assets/products/nokia.png"),
  oppo: require("../assets/products/oppo.png"),
  samsung: require("../assets/products/samsung.png"),
  tecno: require("../assets/products/tecno.png"),
  vivo: require("../assets/products/vivo.png"),
  xiaomi: require("../assets/products/xiaomi.png"),

  // Default fallback (used for all other brands)
  default: require("../assets/products/default.png"),
};

// Brand name mapping (same as ChatAssistantScreen)
const BRAND_IMAGE_MAP = {
  // Mobile brands
  apple: "apple",
  iphone: "apple",
  ipad: "apple",
  macbook: "apple",
  samsung: "samsung",
  galaxy: "samsung",
  huawei: "huawei",
  honor: "huawei",
  xiaomi: "xiaomi",
  redmi: "xiaomi",
  poco: "xiaomi",
  mi: "xiaomi",
  oppo: "oppo",
  vivo: "vivo",
  iqoo: "vivo",
  oneplus: "oneplus",
  realme: "realme",
  motorola: "motorola",
  moto: "motorola",
  nokia: "nokia",
  google: "google",
  pixel: "google",
  lg: "lg",
  sony: "sony",
  xperia: "sony",
  asus: "asus",
  rog: "asus",
  zenfone: "asus",
  // Computer brands
  hp: "hp",
  dell: "dell",
  inspiron: "dell",
  xps: "dell",
  acer: "acer",
  lenovo: "lenovo",
  thinkpad: "lenovo",
  ideapad: "lenovo",
  microsoft: "microsoft",
  surface: "microsoft",
  msi: "msi",
  razer: "razer",
  alienware: "alienware",
  intel: "intel",
  amd: "amd",
};

// DEVICE brands only (NOT processors like Intel/AMD)
const BRAND_SEEDS = [
  "Acer",
  "Apple",
  "Asus",
  "Dell",
  "Hisense",
  "Honor",
  "HP",
  "Huawei",
  "Lenovo",
  "MSI",
  "Nokia",
  "Oppo",
  "Samsung",
  "Tecno",
  "Vivo",
  "Xiaomi",
  "OnePlus",
  "Google",
  "LG",
  "Sony",
  "Motorola",
  "Realme",
  "TCL",
  "Razer",
  "Microsoft",
  "Alienware",
  "ThinkPad",
  "MacBook",
  "iPhone",
  "iPad",
  "Galaxy",
  "Surface",
];

// Extract brand and model from title - ignore processor names
function extractBrandAndModel(rawTitle) {
  if (typeof rawTitle !== "string" || !rawTitle.trim()) {
    return { brand: "", model: rawTitle || "" };
  }

  const title = rawTitle.trim();
  const titleLower = title.toLowerCase();

  // Try to find DEVICE brand in seed list (skip processors)
  for (const seedBrand of BRAND_SEEDS) {
    const brandLower = seedBrand.toLowerCase();

    if (titleLower.startsWith(brandLower)) {
      const model = title.slice(seedBrand.length).trim();
      return { brand: seedBrand, model: model || title };
    }

    const firstWord = title.split(/\s+/)[0];
    if (firstWord.toLowerCase() === brandLower) {
      const model = title.slice(firstWord.length).trim();
      return { brand: firstWord, model: model || title };
    }
  }

  // Don't extract brand from processor-only names
  return { brand: "", model: title };
}

// Get brand-specific image
function getBrandImage(brandName) {
  if (!brandName || typeof brandName !== "string") {
    return BRAND_IMAGES.default;
  }
  const normalized = brandName.toLowerCase().trim();
  if (BRAND_IMAGE_MAP[normalized]) {
    const imageKey = BRAND_IMAGE_MAP[normalized];
    if (BRAND_IMAGES[imageKey]) {
      return BRAND_IMAGES[imageKey];
    }
  }
  return BRAND_IMAGES.default;
}

function isHttpUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// Brand tokens (kept local for v1 static screens)
const GREEN = "#22C55E";
const TEXT = "#111827";
const MUTED = "#6B7280";
const HEADER_MIN = 120; // matched to Profile header band height
const HEADER_MAX = 200; // matched to Profile header band height
const HEADER_H = Math.min(
  Math.max(Math.round(W * 0.32), HEADER_MIN),
  HEADER_MAX,
); // header band sizing copied from Profile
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

const CARD_HORIZONTAL_PADDING = 12;
const CARD_IMAGE_SIZE = 54;
const CARD_INFO_HORIZONTAL_PADDING = 12;
const CARD_RETAILER_LEFT_OFFSET =
  CARD_HORIZONTAL_PADDING + CARD_IMAGE_SIZE + CARD_INFO_HORIZONTAL_PADDING;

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
  const { role } = useAuth();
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
    [mode],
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
      }),
    );
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          goHomeSafe();
          return true;
        },
      );
      return () => {
        subscription.remove();
        isNavigatingRef.current = false;
      };
    }, [goHomeSafe]),
  );
  const formatPrice = useCallback((price) => {
    try {
      return new Intl.NumberFormat("en-ZA", {
        style: "currency",
        currency: "ZAR",
      }).format(price);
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
    (item) => {
      if (!item) {
        return;
      }
      Alert.alert(
        "Remove item",
        "Are you sure you want to remove this product?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: () => removeWishlistItem(item),
          },
        ],
      );
    },
    [removeWishlistItem],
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
  }, [
    items.length,
    resetOrder,
    sortByPriceAsc,
    sortByPriceDesc,
    sortState,
    showToast,
  ]);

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
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
    >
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
              style={({ pressed }) => [
                styles.headerIconBtn,
                { backgroundColor: palette.surface },
                pressed && { opacity: 0.8 },
              ]}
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

      {role === "guest" ? (
        <View style={[styles.centerWrap, { paddingTop: CONTENT_TOP_OFFSET }]}>
          <View
            style={[
              styles.guestPrompt,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={48} color={GREEN} style={{ marginBottom: 16 }} />
            <Text style={[styles.guestPromptTitle, { color: palette.text }]}>Create an account to save wishlist</Text>
            <Text style={[styles.guestPromptMessage, { color: palette.subText }]}>
              Sign up to save your favorite items and access them across all your devices.
            </Text>
            <Pressable
              style={styles.createAccountButton}
              onPress={() => navigation.navigate("Register")}
              accessibilityRole="button"
              accessibilityLabel="Create account"
            >
              <Text style={styles.createAccountButtonText}>Create account</Text>
            </Pressable>
          </View>
        </View>
      ) : items.length === 0 ? (
        <View style={[styles.centerWrap, { paddingTop: CONTENT_TOP_OFFSET }]}>
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.cartWrap}>
              <Ionicons
                name="cart-outline"
                size={EMPTY_ICON_SIZE}
                color={palette.subText}
              />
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
                <Text style={[styles.plusText, { color: palette.subText }]}>
                  ＋
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.title, { color: palette.text }]}>
              No Items Yet
            </Text>
            <Text style={[styles.subtitle, { color: palette.subText }]}>
              Add Items to your wishlist
            </Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: CONTENT_TOP_OFFSET },
          ]}
          renderItem={({ item, index }) => {
            // Get title from item
            const rawTitle = item.title || item.name || "";

            // Extract brand and model from title (handles cases where brand is in title)
            const { brand: extractedBrand, model: extractedModel } =
              extractBrandAndModel(rawTitle);

            // Use explicit brand if available, otherwise use extracted
            const brand = item.brand || extractedBrand;

            // Use extracted model as title (brand removed), fallback to raw title
            const title = brand && extractedModel ? extractedModel : rawTitle;

            // Format price safely
            const priceText =
              item.priceDisplay ||
              (typeof item.price === "number" && !Number.isNaN(item.price)
                ? formatPrice(item.price)
                : "Price not available");

            const linkTarget = item.link || item.url || "";
            const hasValidLink = isHttpUrl(linkTarget);
            const retailerName = prettyRetailer(item.retailer, linkTarget);

            // Use brand-specific image or fallback
            const imageSource =
              item.image && isHttpUrl(item.image)
                ? { uri: item.image }
                : getBrandImage(brand);

            // Colors (same as ChatAssistantScreen)
            const actionBg =
              mode === "dark"
                ? "rgba(255, 255, 255, 0.08)"
                : "rgba(0, 0, 0, 0.04)";
            const priceColor = palette.text;
            const linkIconColor = "#3B82F6"; // Tailwind blue-500
            const heartColor = "#EF4444"; // Tailwind red-500

            const brandTitle = [brand, title].filter(Boolean).join(" ");
            const isLast = index === items.length - 1;

            return (
              <View
                key={item.id}
                style={[
                  styles.pillCard,
                  {
                    backgroundColor: palette.surface,
                    shadowColor: mode === "dark" ? "#000" : "#000",
                  },
                  !isLast && styles.pillCardSpacing,
                ]}
              >
                <View style={styles.pillContent}>
                  {/* Left: Circular Image */}
                  <Image
                    source={imageSource}
                    style={styles.pillImage}
                    resizeMode="cover"
                  />

                  {/* Middle: Info lane */}
                  <View style={styles.pillInfo}>
                    <Text
                      style={[styles.pillTitle, { color: palette.text }]}
                      accessibilityRole="text"
                    >
                      {title}
                    </Text>
                    {brand ? (
                      <Text
                        style={[styles.pillBrand, { color: palette.subText }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {brand}
                      </Text>
                    ) : null}
                  </View>

                  {/* Right: Price + Actions */}
                  <View style={styles.pillRight}>
                    <Text
                      style={[styles.pillPrice, { color: priceColor }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {priceText}
                    </Text>
                    <View style={styles.pillActions}>
                      <Pressable
                        style={[
                          styles.pillButton,
                          { backgroundColor: actionBg },
                        ]}
                        disabled={!hasValidLink}
                        accessibilityRole="button"
                        accessibilityLabel={`Open link for ${brandTitle}`}
                        onPress={() => handleOpen(linkTarget)}
                        hitSlop={10}
                      >
                        <Feather
                          name="external-link"
                          size={16}
                          color={hasValidLink ? linkIconColor : palette.subText}
                        />
                      </Pressable>
                      <Pressable
                        style={[
                          styles.pillButton,
                          { backgroundColor: actionBg },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${brandTitle} from wishlist`}
                        onPress={() => handleRemove(item)}
                        hitSlop={10}
                      >
                        <Ionicons name="heart" size={18} color={heartColor} />
                      </Pressable>
                    </View>
                  </View>
                </View>

                <Text
                  style={[styles.retailerText, { color: palette.subText }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {`From: ${retailerName}`}
                </Text>
              </View>
            );
          }}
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
  guestPrompt: {
    width: "100%",
    paddingVertical: 48,
    paddingHorizontal: 32,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  guestPromptTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  guestPromptMessage: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  createAccountButton: {
    backgroundColor: GREEN,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 180,
    alignItems: "center",
  },
  createAccountButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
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
    left: "50%",
    top: "50%",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -10,
    marginTop: -24,
  },
  plusText: { color: MUTED, fontSize: 18, fontWeight: "700", lineHeight: 20 },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#4B5563",
    letterSpacing: 0.2,
  },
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
  // Apple-like Pill Card (same as ChatAssistantScreen)
  pillCard: {
    flexDirection: "column",
    alignItems: "stretch",
    minHeight: 74,
    paddingHorizontal: CARD_HORIZONTAL_PADDING,
    paddingVertical: 12,
    borderRadius: 26,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    marginBottom: 0,
  },
  pillContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  pillCardSpacing: {
    marginBottom: 12,
  },
  pillImage: {
    width: CARD_IMAGE_SIZE,
    height: CARD_IMAGE_SIZE,
    borderRadius: CARD_IMAGE_SIZE / 2,
    backgroundColor: "rgba(107, 114, 128, 0.12)",
  },
  pillInfo: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
    paddingHorizontal: CARD_INFO_HORIZONTAL_PADDING,
    flexShrink: 1,
  },
  pillTitle: {
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 19,
    flexWrap: "wrap",
    flexShrink: 1,
    includeFontPadding: false,
  },
  pillBrand: {
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 16,
  },
  pillRight: {
    width: 88,
    alignItems: "flex-end",
    justifyContent: "center",
    flexShrink: 0,
  },
  pillPrice: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
    lineHeight: 18,
  },
  pillActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pillButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  retailerText: {
    marginTop: 8,
    fontSize: 12,
    marginLeft: CARD_RETAILER_LEFT_OFFSET,
    paddingRight: CARD_HORIZONTAL_PADDING,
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

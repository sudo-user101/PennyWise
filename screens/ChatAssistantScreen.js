import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  InteractionManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useChat } from "../state/chatStore";
import { flowiseEnabled, sendToFlowise } from "../src/services/flowise";
import { LAPTOP_PRODUCTS } from "./LaptopsList";
import { SMARTPHONE_PRODUCTS } from "./SmartphonesList";
import {
  ensureChat,
  appendMessage,
  subscribeMessages,
} from "../src/services/chatStore";
import { useAuth } from "../src/state/AuthContext";
import { useThemeMode } from "../src/state/ThemeContext";
import { useWishlist } from "../state/wishlistStore";
import { prettyRetailer } from "../src/utils/retailer";

// BACKEND HOOK: define base URL, auth headers/tokens, and session management here when wiring the server.

const BOT_ERROR =
  "Unable to communicate with the server. Please try again later.";
const { width: SCREEN_W } = Dimensions.get("window");
const LOGO_MIN = 220; // floor so it's clearly bigger
const LOGO_MAX = 280; // ceiling so it's not too big
const LOGO_W = Math.max(
  LOGO_MIN,
  Math.min(Math.round(SCREEN_W * 0.55), LOGO_MAX),
);
const LOGO_ASPECT = 3.26; // width / height (keeps proportions crisp)
// If still small on very wide phones, raise 0.52 → 0.56; if too big, lower to 0.48.

const CARD_HORIZONTAL_PADDING = 12;
const CARD_IMAGE_SIZE = 54;
const CARD_INFO_HORIZONTAL_PADDING = 12;
const CARD_RETAILER_LEFT_OFFSET =
  CARD_HORIZONTAL_PADDING + CARD_IMAGE_SIZE + CARD_INFO_HORIZONTAL_PADDING;

// Brand-specific product images (only images that exist in assets/products/)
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

// To add more brands: Add brand-name.png (lowercase) to assets/products/ folder
// Then add the require statement above like: brandname: require("../assets/products/brandname.png")

// Comprehensive brand list for image lookup (100+ brands)
const BRAND_IMAGE_MAP = {
  // Mobile Phone Brands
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
  zte: "zte",
  tcl: "tcl",
  alcatel: "tcl",
  blackberry: "blackberry",

  // Computer Brands - Laptops & Desktops
  hp: "hp",
  dell: "dell",
  inspiron: "dell",
  xps: "dell",
  latitude: "dell",
  acer: "acer",
  aspire: "acer",
  predator: "acer",
  nitro: "acer",
  lenovo: "lenovo",
  thinkpad: "lenovo",
  ideapad: "lenovo",
  yoga: "lenovo",
  legion: "lenovo",
  microsoft: "microsoft",
  surface: "microsoft",
  msi: "msi",
  razer: "razer",
  alienware: "alienware",
  toshiba: "toshiba",
  fujitsu: "fujitsu",

  // Electronics & Appliances (Popular in South Africa)
  hisense: "hisense",
  sinotec: "sinotec",
  skyworth: "skyworth",

  // Gaming & Tech
  nvidia: "nvidia",
  amd: "amd",
  intel: "intel",
  corsair: "corsair",
  logitech: "logitech",

  // Tablets & E-readers
  kindle: "amazon",

  // Smart Home & IoT
  nest: "google",
  ring: "amazon",

  // Wearables
  fitbit: "fitbit",
  garmin: "garmin",
};

// Get brand-specific image or fallback to default
function getBrandImage(brandName) {
  if (!brandName || typeof brandName !== "string") {
    return BRAND_IMAGES.default;
  }

  const normalized = brandName.toLowerCase().trim();

  // Check direct brand match
  if (BRAND_IMAGE_MAP[normalized]) {
    const imageKey = BRAND_IMAGE_MAP[normalized];
    if (BRAND_IMAGES[imageKey]) {
      return BRAND_IMAGES[imageKey];
    }
  }

  // Fallback to default
  return BRAND_IMAGES.default;
}

const PRICE_FORMATTER = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const PRODUCT_KEYS = [
  "products",
  "productsArray",
  "items",
  "results",
  "devices",
  "recommendations",
];
const PRODUCT_TEXT_KEYS = [
  "text",
  "message",
  "response",
  "content",
  "answer",
  "raw",
];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isHttpUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (_error) {
    return false;
  }
}

function parsePriceValue(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const numeric = trimmed
    .replace(/[^0-9,.\s-]/g, "")
    .replace(/\s+/g, "")
    .replace(/,(?=\d{3}\b)/g, "")
    .replace(/,/g, ".");
  const parsed = Number.parseFloat(numeric);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatPriceDisplay(value, fallback) {
  if (Number.isFinite(value)) {
    return PRICE_FORMATTER.format(value);
  }
  if (typeof fallback === "string" && fallback.trim()) {
    const trimmed = fallback.trim();
    if (/\d/.test(trimmed)) {
      const prefixed = /^r/i.test(trimmed)
        ? trimmed.replace(/^r/i, "R")
        : `R ${trimmed}`;
      return prefixed;
    }
    return trimmed;
  }
  return "Price not available";
}

function searchCatalog(query) {
  const budgetPattern = /\b(?:(?:under|below|up to|less than|max(?:imum)?(?: of)?)\s+(?:r\s*)?|r\s*)(\d+(?:[ ,]\d{3})*(?:\.\d{1,2})?)\b/i;
  const budget = query.match(budgetPattern);
  const maxPrice = budget ? parsePriceValue(budget[1]) : Infinity;
  const words = query.toLowerCase().replace(budgetPattern, "").match(/[a-z0-9]+/g) || [];
  const filler = new Set(["a", "an", "and", "best", "cheap", "compare", "find", "for", "i", "me", "my", "please", "show", "some", "the", "want"]);
  const terms = words.filter((word) => !filler.has(word));

  const laptops = LAPTOP_PRODUCTS.map((product) => ({ ...product, category: "laptop notebook computer" }));
  const phones = SMARTPHONE_PRODUCTS.map((product) => ({ ...product, category: "smartphone phone mobile cellphone" }));
  return [...laptops, ...phones].filter((product) => {
    const searchable = `${product.title.toLowerCase()} ${product.category}`;
    return parsePriceValue(product.price) <= maxPrice &&
      terms.every((term) => searchable.includes(term) || (term.endsWith("s") && searchable.includes(term.slice(0, -1))));
  });
}

function sanitizeProductId(raw, index) {
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  if (typeof raw === "number") return String(raw);
  return `product-${index + 1}`;
}

function coerceArrayFromSource(source, depth = 0) {
  if (depth > 3 || source == null) return null;
  if (Array.isArray(source)) return source;
  if (typeof source === "string") {
    const text = source.trim();
    if (!text) return null;
    const attemptParse = (candidate) => {
      try {
        const parsed = JSON.parse(candidate);
        return Array.isArray(parsed) ? parsed : null;
      } catch (_error) {
        return null;
      }
    };
    const direct = attemptParse(text);
    if (direct) return direct;
    const normalizedKeys = text
      .replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'/g, '"');
    const normalized = attemptParse(normalizedKeys);
    if (normalized) return normalized;
    const arrayMatch = text.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      const fromBracket = attemptParse(arrayMatch[0]);
      if (fromBracket) return fromBracket;
    }
    return null;
  }
  if (isPlainObject(source)) {
    for (const key of PRODUCT_KEYS) {
      if (Array.isArray(source[key])) return source[key];
    }
    for (const key of PRODUCT_TEXT_KEYS) {
      const nested = coerceArrayFromSource(source[key], depth + 1);
      if (nested) return nested;
    }
    for (const value of Object.values(source)) {
      const nested = coerceArrayFromSource(value, depth + 1);
      if (nested) return nested;
    }
  }
  return null;
}

// Common brand seed list for brand detection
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

function extractBrandAndModel(rawTitle) {
  if (typeof rawTitle !== "string" || !rawTitle.trim()) {
    return { brand: "", model: rawTitle || "" };
  }

  const title = rawTitle.trim();
  const titleLower = title.toLowerCase();

  // Try to find brand in seed list
  for (const seedBrand of BRAND_SEEDS) {
    const brandLower = seedBrand.toLowerCase();

    // Check if title starts with brand
    if (titleLower.startsWith(brandLower)) {
      const model = title.slice(seedBrand.length).trim();
      return { brand: seedBrand, model: model || title };
    }

    // Check if brand appears as first word
    const firstWord = title.split(/\s+/)[0];
    if (firstWord.toLowerCase() === brandLower) {
      const model = title.slice(firstWord.length).trim();
      return { brand: firstWord, model: model || title };
    }
  }

  // Fallback: use first word as brand
  const tokens = title.split(/\s+/);
  if (tokens.length > 1) {
    const firstToken = tokens[0]
      .replace(/^[^A-Za-z0-9+]+/, "")
      .replace(/[^A-Za-z0-9+]+$/, "");
    if (firstToken) {
      const model = tokens.slice(1).join(" ");
      return { brand: firstToken, model: model || title };
    }
  }

  return { brand: "", model: title };
}

function normalizeFlowiseProducts(raw) {
  const collection = coerceArrayFromSource(raw);
  if (!collection || collection.length === 0) {
    return [];
  }

  const normalized = collection
    .map((item, index) => {
      if (!item) return null;
      const base = isPlainObject(item) ? item : {};
      const id = sanitizeProductId(
        base.id ?? base.productId ?? base.sku ?? base.model,
        index,
      );

      // Get explicit brand or extract from title
      const brandRaw =
        base.brand ?? base.manufacturer ?? base.make ?? base.company ?? "";
      const brandExplicit = typeof brandRaw === "string" ? brandRaw.trim() : "";

      // Get raw title/name
      const titleRaw =
        base.name ??
        base.model ??
        base.title ??
        base.device ??
        base.productName ??
        base.label ??
        base.description ??
        "";
      const rawTitle = typeof titleRaw === "string" ? titleRaw.trim() : "";
      const fullTitle =
        rawTitle || base.description || base.summary || `Product ${index + 1}`;

      // Extract brand and model from title
      const { brand: extractedBrand, model: extractedModel } =
        extractBrandAndModel(fullTitle);

      // Final brand: prefer explicit, fallback to extracted
      const brand = brandExplicit || extractedBrand;

      // Final title: Keep full title for better product identification
      // Only use extracted model if it's substantially different and not empty
      const title = fullTitle;

      const priceDisplaySource =
        base.priceDisplay ??
        base.priceText ??
        base.priceLabel ??
        base.price ??
        base.priceZar ??
        base.priceRand ??
        base.priceInZar ??
        base.cost ??
        base.amount ??
        base.salePrice ??
        base.priceRange ??
        null;
      const priceCandidates = [
        base.priceValue,
        base.price,
        base.priceZar,
        base.priceRand,
        base.priceInZar,
        base.cost,
        base.amount,
        base.salePrice,
        base.priceRange,
        priceDisplaySource,
      ];
      let priceValue = null;
      for (const candidate of priceCandidates) {
        const parsed = parsePriceValue(candidate);
        if (Number.isFinite(parsed)) {
          priceValue = parsed;
          break;
        }
      }
      const priceDisplay = formatPriceDisplay(priceValue, priceDisplaySource);
      const linkRaw =
        base.link ??
        base.url ??
        base.productLink ??
        base.shopUrl ??
        base.href ??
        "";
      const linkTrimmed = typeof linkRaw === "string" ? linkRaw.trim() : "";
      const link = isHttpUrl(linkTrimmed) ? linkTrimmed : "";
      const imageRaw =
        base.image ??
        base.imageUrl ??
        base.thumbnail ??
        base.picture ??
        base.photo ??
        "";
      const image = typeof imageRaw === "string" ? imageRaw.trim() : "";
      const retailerRaw =
        base.retailer ??
        base.store ??
        base.vendor ??
        base.seller ??
        base.shop ??
        base.outlet ??
        base.source ??
        "";
      const retailer =
        typeof retailerRaw === "string" ? retailerRaw.trim() : "";
      return {
        id,
        brand,
        name: title,
        title,
        priceValue,
        priceDisplay,
        link,
        image: image && isHttpUrl(image) ? image : null,
        retailer,
      };
    })
    .filter(Boolean);

  if (!normalized.length) {
    return [];
  }

  const sorted = [...normalized];
  sorted.sort((a, b) => {
    if (Number.isFinite(a.priceValue) && Number.isFinite(b.priceValue)) {
      if (a.priceValue === b.priceValue) return 0;
      return a.priceValue < b.priceValue ? -1 : 1;
    }
    if (Number.isFinite(a.priceValue)) return -1;
    if (Number.isFinite(b.priceValue)) return 1;
    return 0;
  });

  return sorted;
}

function parseProductsFromMessageText(text) {
  if (typeof text !== "string") {
    return null;
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }

  // Try to parse JSON (handle both objects and arrays)
  let parsed;
  const attempts = [
    trimmed,
    trimmed
      .replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'/g, '"'),
  ];

  for (const attempt of attempts) {
    try {
      parsed = JSON.parse(attempt);
      break;
    } catch (_error) {
      parsed = null;
    }
  }

  if (!parsed) {
    return null;
  }

  // Handle direct array format: [{product1}, {product2}, ...]
  if (Array.isArray(parsed)) {
    const normalizedItems = normalizeFlowiseProducts(parsed);
    return normalizedItems.length
      ? { type: "products", items: normalizedItems }
      : null;
  }

  // Handle object format
  if (!isPlainObject(parsed)) {
    return null;
  }

  // Handle {type: "products", items: [...]} format
  if (parsed.type === "products") {
    const normalizedItems = normalizeFlowiseProducts(parsed.items ?? parsed);
    return normalizedItems.length
      ? { type: "products", items: normalizedItems }
      : null;
  }

  // Handle {products: [...]} or {items: [...]} format
  if (parsed.products || parsed.productsArray || parsed.items) {
    const normalizedItems = normalizeFlowiseProducts(parsed);
    return normalizedItems.length
      ? { type: "products", items: normalizedItems }
      : null;
  }

  return null;
}

// Heuristic: detect generic greetings or “how can I help” style replies
function looksLikeGreeting(text) {
  if (typeof text !== "string") return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  const re = /(what\s+tech\s+are\s+you\s+looking\s+for|how\s+can\s+i\s+help|hi\b|hello\b)/i;
  // Short, non-specific, no numbers/links is likely a greeting
  const noNumbersOrLinks = !/[0-9]|https?:\/\//i.test(trimmed);
  return re.test(trimmed) && noNumbersOrLinks && trimmed.length < 140;
}

function TypingIndicator({ palette }) {
  const dots = useRef([
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
  ]).current;

  useEffect(() => {
    const loops = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 140),
          Animated.timing(dot, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 320,
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [dots]);

  return (
    <View style={styles.typingRow}>
      <View
        style={[
          styles.typingIndicator,
          { backgroundColor: palette.assistantBubble },
        ]}
      >
        {dots.map((dot, index) => (
          <Animated.View key={index} style={[styles.dot, { opacity: dot }]} />
        ))}
      </View>
    </View>
  );
}

// Format text for better readability in conversation mode
function formatConversationText(text) {
  if (!text || typeof text !== "string") return text;

  // Add line breaks after numbered list items (e.g., "1. ", "2. ", etc.)
  let formatted = text.replace(/(\d+\.\s\*\*[^*]+\*\*)/g, "\n$1");

  // Add line breaks before numbered items if they don't have one
  formatted = formatted.replace(/([^\n])(\d+\.\s)/g, "$1\n$2");

  // Add extra line break after questions ending with "?"
  formatted = formatted.replace(/(\?)\s+(\d+\.)/g, "$1\n\n$2");

  // Add line break before closing statement
  formatted = formatted.replace(/(Once I have this information)/g, "\n$1");

  // Clean up multiple consecutive line breaks (more than 2)
  formatted = formatted.replace(/\n{3,}/g, "\n\n");

  // Trim leading/trailing whitespace
  return formatted.trim();
}

// Parse text with **bold** markdown and return React elements
function parseTextWithBold(text, baseStyle, isUser) {
  if (!text || typeof text !== "string") {
    return <Text style={baseStyle}>{text}</Text>;
  }

  // Split by **bold** pattern - matches **text** where text doesn't contain *
  const parts = [];
  const regex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Add text before the bold part
    if (match.index > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, match.index),
        bold: false,
      });
    }
    // Add the bold part (without the **)
    parts.push({
      text: match[1],
      bold: true,
    });
    lastIndex = regex.lastIndex;
  }

  // Add remaining text after last bold part
  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      bold: false,
    });
  }

  // If no bold parts found, return simple text
  if (parts.length === 0) {
    return <Text style={baseStyle}>{text}</Text>;
  }

  // Flatten baseStyle array to extract color
  const flatStyle = Array.isArray(baseStyle)
    ? Object.assign({}, ...baseStyle.map(s => typeof s === 'object' ? s : {}))
    : (typeof baseStyle === 'object' ? baseStyle : {});

  // Render parts with appropriate styling
  return (
    <Text style={baseStyle}>
      {parts.map((part, index) => (
        <Text
          key={index}
          style={part.bold ? { fontWeight: "700", color: flatStyle.color } : {}}
        >
          {part.text}
        </Text>
      ))}
    </Text>
  );
}

export default function ChatAssistantScreen({ navigation, route }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(30)).current;
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [inputValue, setInputValue] = useState("");
  const [isLoadingReply, setIsLoadingReply] = useState(false);
  const [messages, setMessages] = useState([]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollIndicator, setShowScrollIndicator] = useState(false);
  const [chatMode, setChatMode] = useState("search"); // "search" or "conversation"
  const scrollIndicatorTimeout = useRef(null);

  // Debug: Log whenever chatMode changes (disabled to reduce logs)
  // useEffect(() => {
  //   if (__DEV__) {
  //     console.log("[ChatAssistant] chatMode state changed to:", chatMode);
  //   }
  // }, [chatMode]);
  const {
    addUser,
    addBot,
    createChat,
    pruneEmpty,
    syncMessages,
    getMessages,
    chats,
    ensureLocalChat,
  } = useChat();
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const [chatId, setChatId] = useState(null);
  const {
    items: wishlistItems,
    addItem: addWishlistItem,
    removeItem: removeWishlistItem,
    add: addWishlistRemote,
    remove: removeWishlistRemote,
    contains: wishlistContains,
  } = useWishlist();

  const wishlistIdSet = useMemo(
    () =>
      new Set(
        (wishlistItems || []).map((entry) => entry?.id || entry?.productId),
      ),
    [wishlistItems],
  );

  useEffect(() => {
    // Always start with a NEW empty chat when screen opens
    // Don't preload old chats - this screen is for new conversations only
    if (!chatId) {
      const newId = createChat();
      console.log("[DEBUG] Creating new empty chat on mount. chatId:", newId);
      setChatId(newId);
    }
  }, [chatId, createChat]);

  // BACKEND HOOK: initialize or resume a chat session here (e.g., fetch/create sessionId).

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(translateAnim, {
        toValue: 0,
        tension: 65,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start(() => {
      inputRef.current?.focus?.();
    });
  }, [fadeAnim, translateAnim]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const timeoutId = setTimeout(() => {
        inputRef.current?.focus?.();
      }, 80);

      const interactionHandle = InteractionManager.runAfterInteractions(() => {
        if (isActive) {
          inputRef.current?.focus?.();
        }
      });

      return () => {
        isActive = false;
        clearTimeout(timeoutId);
        interactionHandle?.cancel?.();
        if (chatId) {
          pruneEmpty(chatId);
        }
      };
    }, [chatId, pruneEmpty]),
  );

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  // Load chat mode from AsyncStorage on mount (prevents flash of wrong icon)
  useEffect(() => {
    let mounted = true;
    async function loadInitialChatMode() {
      try {
        // Always load from AsyncStorage to get the latest saved mode
        const value = await AsyncStorage.getItem("pennywise:chatMode");
        if (value !== null && mounted) {
          setChatMode(value); // "search" or "conversation"
        }
      } catch (error) {
        // Silent fail
      }
    }
    loadInitialChatMode();
    return () => {
      mounted = false;
    };
  }, []); // Empty dependency array - only run on mount

  // Also reload on focus to catch any external changes
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      async function reloadChatMode() {
        try {
          const value = await AsyncStorage.getItem("pennywise:chatMode");
          if (value !== null && mounted) {
            setChatMode(value);
          }
        } catch (error) {
          // Silent fail
        }
      }
      reloadChatMode();
      return () => {
        mounted = false;
      };
    }, [])
  );

  const handleScroll = useCallback((event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const scrollableHeight = contentSize.height - layoutMeasurement.height;

    if (scrollableHeight > 0) {
      const progress = contentOffset.y / scrollableHeight;
      setScrollProgress(Math.max(0, Math.min(1, progress)));
      setShowScrollIndicator(true);

      // Auto-hide after 1.5 seconds of no scrolling
      if (scrollIndicatorTimeout.current) {
        clearTimeout(scrollIndicatorTimeout.current);
      }
      scrollIndicatorTimeout.current = setTimeout(() => {
        setShowScrollIndicator(false);
      }, 1500);
    } else {
      setShowScrollIndicator(false);
    }
  }, []);

  const handleToggleChatMode = useCallback(async () => {
    const newMode = chatMode === "search" ? "conversation" : "search";
    setChatMode(newMode);
    try {
      await AsyncStorage.setItem("pennywise:chatMode", newMode);
    } catch (error) {
      // Silent fail
    }
  }, [chatMode]);

  const { user, role } = useAuth();
  const { mode } = useThemeMode();

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? "#0F1115" : "#FFFFFF",
      headerBg: mode === "dark" ? "#111827" : "#FFFFFF",
      border: mode === "dark" ? "#1F2937" : "#E5E7EB",
      text: mode === "dark" ? "#F9FAFB" : "#111827",
      subText: mode === "dark" ? "#D1D5DB" : "#6B7280",
      assistantBubble: mode === "dark" ? "#1F2937" : "#F3F4F6",
      bubbleText: mode === "dark" ? "#F9FAFB" : "#111827",
      inputBg: mode === "dark" ? "#111827" : "#FFFFFF",
      icon: mode === "dark" ? "#F9FAFB" : "#111827",
      placeholder: "#9CA3AF",
      closeBg: mode === "dark" ? "#1F2937" : "#FFFFFFEE",
      sendBg: mode === "dark" ? "#064E3B" : "#ECFDF5",
    }),
    [mode],
  );
  const containerBackground = mode === "dark" ? palette.background : "#FFFFFF";

  const interpretMessage = useCallback((entry) => {
    if (!entry || entry.role !== "assistant") {
      return entry;
    }
    const payload = parseProductsFromMessageText(entry.text);
    if (payload?.items?.length) {
      return {
        ...entry,
        type: "products",
        products: payload.items,
      };
    }
    return entry;
  }, []);

  const buildWishlistEntry = useCallback((product) => {
    if (!product) return null;
    const numericPrice = Number.isFinite(product.priceValue)
      ? product.priceValue
      : parsePriceValue(product.priceDisplay);
    const link = product.link || product.url || "";
    return {
      id: product.id,
      productId: product.id,
      title: product.title,
      name: product.name,
      brand: product.brand,
      price: Number.isFinite(numericPrice) ? numericPrice : 0,
      priceDisplay: product.priceDisplay,
      image: product.image,
      link,
      url: link,
      retailer: prettyRetailer(product.retailer, link),
      addedAt: Date.now(),
    };
  }, []);

  const handleOpenProductLink = useCallback((product) => {
    const target = product?.link || product?.url;
    if (!target || !isHttpUrl(target)) {
      if (__DEV__) {
        console.log(
          "[chat][link] ⚠️ No valid link for",
          product?.title || product?.name,
        );
      }
      return;
    }
    Linking.openURL(target).catch(() => {
      // Silent fail
    });
  }, []);

  const handleToggleWishlist = useCallback(
    (product) => {
      if (!product) return;
      const isSaved =
        (typeof wishlistContains === "function" &&
          wishlistContains(product.id)) ||
        wishlistIdSet.has(product.id);
      if (role === "guest" || !user?.uid) {
        Alert.alert(
          "Create an account",
          "Sign up to save items to your wishlist and access them across all your devices.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Create an account",
              onPress: () => navigation.navigate("Register"),
            },
          ]
        );
        return;
      }
      const entry = buildWishlistEntry(product);
      if (!entry) return;
      if (isSaved) {
        removeWishlistItem(entry);
        removeWishlistRemote(entry).catch(() => {
          // Silent fail
        });
      } else {
        addWishlistItem(entry);
        addWishlistRemote(entry).catch(() => {
          // Silent fail
        });
      }
    },
    [
      addWishlistItem,
      addWishlistRemote,
      buildWishlistEntry,
      navigation,
      removeWishlistItem,
      removeWishlistRemote,
      role,
      user?.uid,
      wishlistContains,
      wishlistIdSet,
    ],
  );

  const reportChatError = useCallback((error, fallbackMessage) => {
    const code = error?.code || "unknown";
    const message = error?.message || String(error);
    console.error("[chat][error]", code, message);
    Alert.alert("Chat issue", fallbackMessage);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      return undefined;
    }

    // For guest users, get messages from the chat store instead of Firebase
    if (role === "guest") {
      const storeMessages = getMessages(chatId);
      console.log("[DEBUG] Guest messages from store:", storeMessages.length);
      const enriched = storeMessages.map(interpretMessage);
      console.log("[DEBUG] Guest enriched messages:", enriched.length);
      setMessages(enriched);
      return undefined;
    }

    // For registered users, subscribe to Firebase
    if (!user?.uid) {
      setMessages([]);
      return undefined;
    }

    let unsubscribe;
    try {
      unsubscribe = subscribeMessages(user.uid, chatId, (rows) => {
        const normalized = rows.map((row) => {
          const rawAt = row.at ?? row.createdAt ?? row.sentAt ?? row.timestamp;
          const atValue = rawAt?.toMillis?.()
            ? rawAt.toMillis()
            : typeof rawAt === "number"
              ? rawAt
              : Date.now();
          const message = {
            id: row.id,
            role: row.role === "bot" ? "assistant" : row.role,
            text: row.text || "",
            at: atValue,
          };
          // Preserve chatMode if present
          if (row.chatMode) {
            message.chatMode = row.chatMode;
          }
          return message;
        });
        const enriched = normalized.map(interpretMessage);
        setMessages(enriched);
        syncMessages(chatId, enriched);
      });
    } catch (error) {
      if (String(error?.message || error).includes("No signed-in user")) {
        console.error("[chat][error]", "listen", error?.message || error);
      } else {
        reportChatError(error, "Unable to load messages. Please try again.");
      }
      setMessages([]);
      return undefined;
    }

    return () => {
      unsubscribe?.();
    };
  }, [chatId, chats, getMessages, interpretMessage, reportChatError, role, syncMessages, user?.uid]);

  // Sync local messages state with store when chats change
  useEffect(() => {
    if (!chatId) return;

    // Get messages from store for this chatId
    const storeMessages = getMessages(chatId);
    const enriched = storeMessages.map(interpretMessage);

    console.log("[DEBUG] Syncing local messages with store. chatId:", chatId, "Count:", enriched.length);
    setMessages(enriched);
  }, [chatId, chats, getMessages, interpretMessage]);

  const handleSend = useCallback(async () => {
    const requestMode = flowiseEnabled ? chatMode : "search";
    if (!chatId) {
      console.error("[DEBUG] handleSend: chatId is undefined or null");
      return;
    }

    const trimmed = (inputValue || "").trim();
    console.log("[DEBUG] handleSend: input value:", inputValue, "trimmed:", trimmed, "length:", trimmed.length);

    if (!trimmed) {
      console.log("[DEBUG] handleSend: Empty message, skipping");
      return;
    }

    if (isLoadingReply) {
      console.log("[DEBUG] handleSend: Already sending, preventing double-send");
      return;
    }

    // Ensure local chat exists before any operations
    ensureLocalChat(chatId);
    console.log("[DEBUG] handleSend: chatId normalized:", chatId);

    const userEntry = addUser(chatId, trimmed, requestMode);
    console.log("[DEBUG] handleSend: userEntry returned:", userEntry);

    if (!userEntry?.message) {
      console.error("[DEBUG] handleSend: No message created by addUser");
      return;
    }

    console.log("[DEBUG] handleSend: User message added. Clearing input and starting reply fetch.");
    setInputValue("");
    setIsLoadingReply(true);

    const uid = user?.uid;
    const shouldSaveChat = uid && role !== "guest";

    if (shouldSaveChat) {
      try {
        await ensureChat(uid, chatId, userEntry.title || "New chat");
      } catch (error) {
        reportChatError(error, "Couldn't save your chat.");
      }
    }

    try {
      if (shouldSaveChat) {
        await appendMessage(uid, chatId, userEntry.message);
      }
    } catch (error) {
      reportChatError(error, "Couldn't save your message.");
    }

    try {
      // First attempt: plain query, scoped by chatId for session continuity
      const catalogMatches = flowiseEnabled ? null : searchCatalog(trimmed);
      let flowiseRes = catalogMatches
        ? catalogMatches.length
          ? { type: "products", items: catalogMatches }
          : "No matching products in the saved catalog. Try a brand, phone, or laptop."
        : await sendToFlowise(trimmed, { chatId, chatMode: requestMode });

      // DEBUG: Check response
      console.log("[DEBUG] Flowise response:", typeof flowiseRes, flowiseRes);

      let products = [];
      let handled = false;

      // Only try to parse products in search mode
      if (requestMode === "search") {
        products = normalizeFlowiseProducts(flowiseRes);
        console.log("[DEBUG] Products parsed:", products.length);

        if (products.length) {
          handled = true;
          console.log("[DEBUG] Showing products");
          const payload = { type: "products", items: products };
          const payloadText = JSON.stringify(payload);

          // Create bot entry - this already adds to store
          const botEntry = addBot(chatId, payloadText, requestMode);
          console.log("[DEBUG] Bot entry created:", botEntry);

          if (botEntry?.message) {
            // Enrich with parsed data for rendering
            botEntry.message.type = "products";
            botEntry.message.products = products;

            console.log("[DEBUG] Products message added to store. Count:", getMessages(chatId).length);

            // Remote save is best-effort
            if (shouldSaveChat) {
              try {
                await appendMessage(uid, chatId, botEntry.message);
              } catch (error) {
                console.error("[DEBUG] Remote save failed but message already visible:", error);
              }
            }
          }
        }
      }

      if (!handled) {
        // If first reply looks like a greeting or contains no products, retry once
        let firstReplyText =
          typeof flowiseRes === "string"
            ? flowiseRes
            : flowiseRes?.text ||
              flowiseRes?.message ||
              flowiseRes?.response ||
              "";

        // Only retry with product format in search mode, not conversation mode
        if (flowiseEnabled && requestMode === "search" && products.length === 0 && looksLikeGreeting(firstReplyText)) {
          const forcedPrompt =
            `User request: "${trimmed}"\n` +
            "Return ONLY a JSON object: {\"type\":\"products\",\"items\":[{\"id\":string,\"title\":string,\"brand\":string,\"priceValue\":number,\"priceDisplay\":string,\"link\":string,\"image\":string,\"retailer\":string}...]} with prices in ZAR and at least 3 items. No prose.";
          try {
            flowiseRes = await sendToFlowise(forcedPrompt, { chatId, chatMode });
            products = normalizeFlowiseProducts(flowiseRes);
          } catch (retryErr) {
            // Silent fail
          }
        }

        if (products.length) {
          handled = true;
          const payload = { type: "products", items: products };
          const payloadText = JSON.stringify(payload);

          // Create bot entry - this already adds to store
          const botEntry = addBot(chatId, payloadText, chatMode);
          console.log("[DEBUG] Bot entry created (retry path):", botEntry);

          if (botEntry?.message) {
            // Enrich with parsed data for rendering
            botEntry.message.type = "products";
            botEntry.message.products = products;

            console.log("[DEBUG] Products message added to store (retry). Count:", getMessages(chatId).length);

            // Remote save is best-effort
            if (shouldSaveChat) {
              try {
                await appendMessage(uid, chatId, botEntry.message);
              } catch (error) {
                console.error("[DEBUG] Remote save failed but message already visible (retry):", error);
              }
            }
          }
        }

      }

      if (!handled) {
        console.log("[DEBUG] Showing text response");
        let botReply =
          typeof flowiseRes === "string"
            ? flowiseRes
            : flowiseRes?.text ||
              flowiseRes?.message ||
              flowiseRes?.response ||
              JSON.stringify(flowiseRes);

        console.log("[DEBUG] Bot reply text:", botReply?.substring(0, 100));

        // Format text for better readability in conversation mode
        botReply = formatConversationText(botReply);

        // Create bot entry - this already adds to store
          const botEntry = addBot(chatId, botReply, requestMode);
        console.log("[DEBUG] Text bot entry created:", botEntry);

        if (botEntry?.message) {
          console.log("[DEBUG] Text message added to store. Count:", getMessages(chatId).length);

          // Remote save is best-effort
          if (shouldSaveChat) {
            try {
              await appendMessage(uid, chatId, botEntry.message);
            } catch (error) {
              console.error("[DEBUG] Remote save failed but message already visible:", error);
            }
          }
        }
      }
    } catch (error) {
      // Error handling - show error message to user
      console.error("[DEBUG] Flowise error:", error);

      const failEntry = addBot(chatId, BOT_ERROR, chatMode);
      if (failEntry?.message) {
        console.log("[DEBUG] Error message added to store. Count:", getMessages(chatId).length);

        // Remote save is best-effort
        if (shouldSaveChat) {
          try {
            await appendMessage(uid, chatId, failEntry.message);
          } catch (appendError) {
            console.error("[DEBUG] Failed to save error message remotely:", appendError);
          }
        }
      }
    } finally {
      setIsLoadingReply(false);
    }
  }, [
    addBot,
    addUser,
    appendMessage,
    chatId,
    chatMode,
    ensureChat,
    ensureLocalChat,
    getMessages,
    inputValue,
    isLoadingReply,
    reportChatError,
    role,
    user?.uid,
  ]);

  const renderItem = ({ item }) => {
    console.log("[DEBUG] renderItem: Rendering message. ID:", item.id, "role:", item.role, "type:", item.type, "text preview:", item.text?.substring(0, 30));
    const isUser = item.role === "user";
    if (
      item.type === "products" &&
      Array.isArray(item.products) &&
      item.products.length > 0
    ) {
      return (
        <View style={[styles.messageRow, { justifyContent: "flex-start" }]}>
          <View
            style={[
              styles.productsBubble,
              {
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.productList}>
              {item.products.map((product, index) => {
                // Extract labels
                const title = product.title || product.name || "";
                const brand = product.brand || "";
                const rawRetailer =
                  typeof product.retailer === "string" ? product.retailer : "";
                const linkTarget = product.link || product.url || "";
                const retailerName = prettyRetailer(rawRetailer, linkTarget);
                const priceText =
                  typeof product.priceDisplay === "string" &&
                  product.priceDisplay.trim()
                    ? product.priceDisplay
                    : "Price not available";

                // State
                const isSaved =
                  (typeof wishlistContains === "function" &&
                    wishlistContains(product.id)) ||
                  wishlistIdSet.has(product.id);
                const hasValidLink = isHttpUrl(linkTarget);

                // Assets - Use brand-specific image or fallback to default
                const imageSource =
                  product.image && isHttpUrl(product.image)
                    ? { uri: product.image }
                    : getBrandImage(brand);

                // Accessibility
                const brandTitle = [brand, title].filter(Boolean).join(" ");
                const cardLabel = `${brandTitle}, priced ${priceText}, from ${retailerName}`;
                const brandLabel =
                  brand || (rawRetailer ? `Sold by ${retailerName}` : "");

                // Colors (Apple-like pill design)
                const actionBg =
                  mode === "dark"
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(0, 0, 0, 0.04)";
                const priceColor =
                  priceText === "Price not available"
                    ? palette.subText
                    : palette.bubbleText;
                const linkIconColor = "#3B82F6"; // Tailwind blue-500
                const heartColor = "#EF4444"; // Tailwind red-500 (both outline and filled)
                const cardBackground =
                  mode === "dark" ? palette.assistantBubble : "#FFFFFF";

                const isLast = index === item.products.length - 1;

                return (
                  <View
                    key={product.id}
                    style={[
                      styles.pillCard,
                      {
                        backgroundColor: cardBackground,
                        shadowColor: mode === "dark" ? "#000" : "#000",
                      },
                      !isLast && styles.pillCardSpacing,
                    ]}
                    accessible
                    accessibilityLabel={cardLabel}
                  >
                    <View style={styles.pillContent}>
                      {/* Left: Circular Image */}
                      <Image
                        source={imageSource}
                        style={styles.pillImage}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />

                      {/* Middle: Info lane */}
                      <View style={styles.pillInfo}>
                        <Text
                          style={[
                            styles.pillTitle,
                            { color: palette.bubbleText },
                          ]}
                          numberOfLines={3}
                          ellipsizeMode="tail"
                          accessibilityRole="text"
                        >
                          {title}
                        </Text>
                        {brandLabel ? (
                          <Text
                            style={[
                              styles.pillBrand,
                              { color: palette.subText },
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {brandLabel}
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
                            onPress={() => handleOpenProductLink(product)}
                            hitSlop={10}
                          >
                            <Feather
                              name="external-link"
                              size={16}
                              color={
                                hasValidLink ? linkIconColor : palette.subText
                              }
                            />
                          </Pressable>
                          <Pressable
                            style={[
                              styles.pillButton,
                              { backgroundColor: actionBg },
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel={
                              isSaved
                                ? `Remove ${brandTitle} from wishlist`
                                : `Add ${brandTitle} to wishlist`
                            }
                            onPress={() => handleToggleWishlist(product)}
                            hitSlop={10}
                          >
                            <Ionicons
                              name={isSaved ? "heart" : "heart-outline"}
                              size={18}
                              color={heartColor}
                            />
                          </Pressable>
                        </View>
                      </View>
                    </View>

                    <Text
                      style={[styles.pillRetailer, { color: palette.subText }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {`From: ${retailerName}`}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      );
    }

    return (
      <View
        style={[
          styles.messageRow,
          { justifyContent: isUser ? "flex-end" : "flex-start" },
        ]}
      >
        <View
          style={[
            styles.bubble,
            isUser
              ? styles.userBubble
              : [
                  styles.assistantBubble,
                  { backgroundColor: palette.assistantBubble },
                ],
          ]}
        >
          {parseTextWithBold(
            item.text,
            [
              styles.bubbleText,
              { color: isUser ? "#FFFFFF" : palette.bubbleText },
            ],
            isUser
          )}
        </View>
      </View>
    );
  };

  const handleClose = useCallback(() => {
    if (chatId) {
      pruneEmpty(chatId);
    }
    navigation.goBack();
  }, [chatId, pruneEmpty, navigation]);

  return (
    <SafeAreaView
      edges={["bottom", "left", "right"]}
      style={[styles.safe, { backgroundColor: containerBackground }]}
    >
      <Animated.View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            height: insets.top + 64,
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }],
            backgroundColor: palette.headerBg,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close chat"
          hitSlop={10}
          style={({ pressed }) => [
            styles.closeBtn,
            {
              opacity: pressed ? 0.85 : 1,
              backgroundColor: palette.closeBg,
            },
          ]}
        >
          <Feather name="x" size={22} color={palette.text} />
        </Pressable>

        <Image
          source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
          style={styles.headerLogo}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel="Pennywise logo"
        />

        {flowiseEnabled && <Pressable
          onPress={handleToggleChatMode}
          accessibilityRole="button"
          accessibilityLabel={`Switch to ${chatMode === "search" ? "conversation" : "search"} mode`}
          hitSlop={10}
          style={({ pressed }) => [
            styles.modeToggleBtn,
            {
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Ionicons
            name={chatMode === "search" ? "globe-outline" : "chatbubble-outline"}
            size={22}
            color={palette.icon}
          />
        </Pressable>}
      </Animated.View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 16 : 0}
      >
        <Animated.View
          style={{
            flex: 1,
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }],
            backgroundColor: containerBackground,
          }}
        >
          {console.log("[DEBUG] FlatList data. chatId:", chatId, "message count:", messages.length, "messages:", messages.map(m => ({ id: m.id, role: m.role, type: m.type })))}
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            style={{ backgroundColor: "transparent" }}
            contentContainerStyle={[
              styles.messagesContent,
              { backgroundColor: "transparent" },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={!flowiseEnabled ? (
              <Text style={{ color: palette.subText, paddingBottom: 12 }}>
                Saved catalog · Check retailer links for current prices.
              </Text>
            ) : null}
            ListFooterComponent={
              isLoadingReply ? <TypingIndicator palette={palette} /> : null
            }
            onScroll={handleScroll}
            scrollEventThrottle={16}
          />
        </Animated.View>

        {showScrollIndicator && messages.length > 3 && (
          <View style={styles.scrollIndicatorContainer} pointerEvents="none">
            <View
              style={[
                styles.scrollIndicatorTrack,
                {
                  backgroundColor:
                    mode === "dark"
                      ? "rgba(255, 255, 255, 0.1)"
                      : "rgba(0, 0, 0, 0.1)",
                },
              ]}
            >
              <View
                style={[
                  styles.scrollIndicatorThumb,
                  {
                    backgroundColor:
                      mode === "dark"
                        ? "rgba(255, 255, 255, 0.5)"
                        : "rgba(0, 0, 0, 0.4)",
                    top: `${scrollProgress * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
        )}

        <Animated.View
          style={[
            styles.inputBar,
            {
              opacity: fadeAnim,
              transform: [{ translateY: translateAnim }],
              borderTopColor: palette.border,
              backgroundColor: palette.headerBg,
            },
          ]}
        >
          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              {
                borderColor: palette.border,
                backgroundColor: palette.inputBg,
                color: palette.text,
              },
            ]}
            placeholder={flowiseEnabled ? "Message…" : "Search phones or laptops"}
            placeholderTextColor={palette.placeholder}
            accessibilityLabel={flowiseEnabled ? "Message composer" : "Search products"}
            returnKeyType="send"
            autoFocus
            blurOnSubmit={Platform.OS === "android" ? false : undefined}
            value={inputValue}
            onChangeText={setInputValue}
            onSubmitEditing={handleSend}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={handleSend}
            style={({ pressed }) => [
              styles.sendBtn,
              { backgroundColor: palette.sendBg },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons name="send" size={18} color="#22C55E" />
          </Pressable>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  typingRow: {
    paddingVertical: 12,
    paddingRight: 12,
    alignItems: "flex-start",
  },
  typingIndicator: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#CBD5F5",
    marginHorizontal: 4,
  },
  closeBtn: {
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  modeToggleBtn: {
    position: "absolute",
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLogo: {
    width: LOGO_W,
    height: undefined,
    aspectRatio: LOGO_ASPECT,
  },
  headerSpacer: {
    position: "absolute",
    right: 12,
    width: 40,
    height: 40,
  },
  flex: { flex: 1 },
  messagesContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  messageRow: { marginBottom: 12, flexDirection: "row" },
  bubble: {
    maxWidth: "88%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  assistantBubble: { backgroundColor: "transparent", borderTopLeftRadius: 4 },
  userBubble: { backgroundColor: "#22C55E", borderTopRightRadius: 4 },
  bubbleText: { fontSize: 14.5, color: "#111827", lineHeight: 21 },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "transparent",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "transparent",
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#111827",
    marginRight: 12,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  productsBubble: {
    width: "96%",
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  productList: {
    flexDirection: "column",
  },
  // Apple-like Pill Card (exact specs)
  pillCard: {
    flexDirection: "column",
    alignItems: "stretch",
    paddingHorizontal: CARD_HORIZONTAL_PADDING,
    paddingVertical: 12,
    borderRadius: 26,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pillContent: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  pillCardSpacing: {
    marginBottom: 12,
  },
  pillImage: {
    width: CARD_IMAGE_SIZE,
    height: CARD_IMAGE_SIZE,
    borderRadius: CARD_IMAGE_SIZE / 2,
    backgroundColor: "#F9FAFB",
    marginTop: 2,
    padding: 4,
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
  pillRetailer: {
    fontSize: 12,
    marginTop: 8,
    marginBottom: 2,
    marginLeft: CARD_RETAILER_LEFT_OFFSET,
    paddingRight: CARD_HORIZONTAL_PADDING,
    flexShrink: 1,
  },
  scrollIndicatorContainer: {
    position: "absolute",
    right: 4,
    top: 60,
    bottom: 80,
    width: 6,
    justifyContent: "center",
    zIndex: 100,
  },
  scrollIndicatorTrack: {
    width: 4,
    height: "100%",
    borderRadius: 2,
    alignSelf: "center",
    position: "relative",
  },
  scrollIndicatorThumb: {
    position: "absolute",
    width: 4,
    height: 40,
    borderRadius: 2,
    alignSelf: "center",
  },
});

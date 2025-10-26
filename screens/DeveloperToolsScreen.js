import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Switch, ScrollView, StyleSheet, Pressable, Alert, Platform } from "react-native";
import { sendToFlowise } from "../src/services/flowise";
import { useAuth } from "../src/state/AuthContext";
import { useUser } from "../state/userStore";
import { getFirestoreInstance } from "../src/utils/firebaseAccess";
const db = getFirestoreInstance();
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useThemeMode } from "../src/state/ThemeContext";
// TODO(wishlist): Re-enable developer wishlist helpers when UI returns.
// import { useWishlist, useWishlistTestItem } from "../state/wishlistStore";
import { SMARTPHONE_PRODUCTS } from "./SmartphonesList";
import { LAPTOP_PRODUCTS } from "./LaptopsList";

const PRODUCT_NOTIFICATION_INTERVAL_SECONDS = 60 * 60 * 24 * 3; // scaffolded for future automation
const PRODUCT_NOTIFICATION_BATCH = 6; // scaffolded for future automation windows

export default function DeveloperToolsScreen() {
  const { role } = useAuth();
  const { profile } = useUser();
  const { mode, setMode } = useThemeMode();
  // TODO(wishlist): Dev wishlist helpers disabled while real wishlist backend is in place.
  // const {
  //   addItem: addWishlistItem,
  //   clear: clearWishlist,
  //   clearExtras,
  //   contains,
  //   extraProducts,
  //   addRandomExtras,
  // } = useWishlist();
  // const wishlistTestItem = useWishlistTestItem();
  const navigation = useNavigation();
  const [togNotif, setNotif] = useState(false);
  const [togNotifProducts, setNotifProducts] = useState(false);
  const [togDark, setDark] = useState(mode === "dark");
  const [togFlowise, setFlowise] = useState(false);
  const [togDb, setDb] = useState(false);
  // TODO(wishlist): Wishlist dev toggle removed until UI is reworked.
  // const [togWishlist, setWishlist] = useState(false);
  const [resultsMode, setResults] = useState(false);
  const [logs, setLogs] = useState(["Developer Tools ready"]);
  const scrollRef = useRef(null);
  const notificationsModuleRef = useRef(null);
  const notificationHandlerRegisteredRef = useRef(false);
  const notificationChannelRegisteredRef = useRef(false);
  const nextCategoryRef = useRef("smartphone");
  const lastProductByCategoryRef = useRef({ smartphone: null, laptop: null });

  const isDark = mode === "dark";
  const isAdmin = role === "admin";

  if (!isAdmin) {
    return (
      <View style={[styles.container, isDark ? stylesDark.container : stylesLight.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={[styles.title, isDark ? stylesDark.title : stylesLight.title]}>Developer Tools are for admins.</Text>
      </View>
    );
  }

  const push = useCallback((message) => {
    setLogs((prev) => [...prev, `[${new Date().toISOString()}] ${message}`]);
    setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 50);
  }, []);

  const clearIf = useCallback(() => {
    if (!resultsMode) setLogs([]);
  }, [resultsMode]);

  useEffect(() => {
    setDark(mode === "dark");
  }, [mode]);

  const featureFlags = useMemo(() => {
    const hasNotifications = isAdmin || !!profile?.notifications;
    const hasDatabase = Boolean(db);
    const isGuest = role === "guest";
    return { hasNotifications, hasDatabase, isGuest };
  }, [profile?.notifications, role, db, isAdmin]);

  useEffect(() => {
    push(`Admin Notification: ${featureFlags.hasNotifications ? "True" : "False"}`);
    push(`Database Users: ${featureFlags.hasDatabase ? "True" : "False"}`);
    push(`Guest: ${featureFlags.isGuest ? "True" : "False"}`);
  }, [featureFlags, push]);

  // TODO(wishlist): Wishlist dev sync disabled alongside UI.
  // useEffect(() => {
  //   if (!contains) return;
  //   const hasSeed = contains(wishlistTestItem.id);
  //   setWishlist(hasSeed);
  // }, [contains, wishlistTestItem.id]);

  const pickNextProduct = useCallback(() => {
    let category = nextCategoryRef.current;
    let pool = category === "smartphone" ? SMARTPHONE_PRODUCTS : LAPTOP_PRODUCTS;

    if (pool.length === 0) {
      const alternate = category === "smartphone" ? "laptop" : "smartphone";
      const alternatePool = alternate === "smartphone" ? SMARTPHONE_PRODUCTS : LAPTOP_PRODUCTS;
      if (alternatePool.length === 0) {
        return null;
      }
      category = alternate;
      pool = alternatePool;
    }

    let product = pool[Math.floor(Math.random() * pool.length)];
    const lastForCategory = lastProductByCategoryRef.current[category];
    if (pool.length > 1) {
      let guard = 0;
      while (product?.id === lastForCategory?.id && guard < 5) {
        product = pool[Math.floor(Math.random() * pool.length)];
        guard += 1;
      }
    }
    lastProductByCategoryRef.current[category] = product;
    nextCategoryRef.current = category === "smartphone" ? "laptop" : "smartphone";
    return { ...product, category };
  }, []);

  const buildProductNotificationContent = useCallback((product) => {
    const fallbackSubtitle = "Try PennyWise for the latest deals";
    return {
      title: product?.title ?? "Featured product",
      body: product?.subtitle ?? fallbackSubtitle,
      data: {
        productId: product?.id ?? "unknown",
        source: "developer-tools",
      },
    };
  }, []);

  const ensureNotificationPermissions = useCallback(async () => {
    let notifications = notificationsModuleRef.current;
    if (!notifications) {
      try {
        const mod = await import("expo-notifications");
        notificationsModuleRef.current = mod;
        notifications = mod;
      } catch (error) {
        return { granted: false, simulated: true, error };
      }
    }

    if (!notificationHandlerRegisteredRef.current && notifications?.setNotificationHandler) {
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      notificationHandlerRegisteredRef.current = true;
    }

    if (
      Platform.OS === "android" &&
      notifications?.setNotificationChannelAsync &&
      !notificationChannelRegisteredRef.current
    ) {
      try {
        await notifications.setNotificationChannelAsync("devtools-products", {
          name: "Developer Tools Products",
          importance: notifications.AndroidImportance ? notifications.AndroidImportance.DEFAULT : 3,
          sound: "default",
          vibrationPattern: [250, 250, 250, 250],
          lightColor: "#22C55E",
        });
      } catch (channelError) {
        // ignore channel errors but keep going
      }
      notificationChannelRegisteredRef.current = true;
    }

    try {
      const perm = await notifications.getPermissionsAsync();
      let status = perm?.status;
      if (status !== "granted") {
        const ask = await notifications.requestPermissionsAsync();
        status = ask?.status;
      }
      const granted = status === "granted";
      return { granted, simulated: false, module: notifications };
    } catch (error) {
      return { granted: false, simulated: false, error };
    }
  }, []);

  const onNotif = useCallback(
    async (value) => {
      setNotif(value);
      if (!value) return;
      clearIf();
      push("testing notification feature");
      const permission = await ensureNotificationPermissions();
      if (permission.simulated) {
        push("permission: simulated-granted (Expo Go)");
        push("feature: worked (simulated push notification)");
        return;
      }
      if (permission.error) {
        push(`feature: didn't work (${permission.error?.message || permission.error})`);
        return;
      }
      if (!permission.granted) {
        push("feature: didn't work (notification permission denied)");
        return;
      }
      try {
        const notifications = permission.module ?? notificationsModuleRef.current;
        await notifications.scheduleNotificationAsync({
          content: { title: "PennyWise", body: "Testing Push Notification" },
          trigger: null,
        });
        push("permission: granted");
        push("feature: worked");
      } catch (error) {
        push(`feature: didn't work (${error?.message || error})`);
      }
    },
    [clearIf, ensureNotificationPermissions, push]
  );

  const onNotifProducts = useCallback(
    async (value) => {
      setNotifProducts(value);
      clearIf();
      if (value) {
        const cadenceDays = Math.round(PRODUCT_NOTIFICATION_INTERVAL_SECONDS / (60 * 60 * 24));
        push(
          `product notifications: automation scaffold ready (targets ~${cadenceDays}-day cadence with ${PRODUCT_NOTIFICATION_BATCH} staged sends when enabled; awaiting rollout via production settings).`
        );
        const permission = await ensureNotificationPermissions();
        if (permission.simulated) {
          push("product notifications: running inside Expo Go preview; automation remains disabled.");
          return;
        }
        if (permission.error) {
          push(`product notifications: permission check failed (${permission.error?.message || permission.error})`);
          return;
        }
        if (!permission.granted) {
          push("product notifications: permission denied (automation disabled).");
          return;
        }
        push("product notifications: device ready, waiting for production enablement.");
      } else {
        push("product notifications: toggle off");
        nextCategoryRef.current = "smartphone";
        lastProductByCategoryRef.current = { smartphone: null, laptop: null };
      }
    },
    [clearIf, ensureNotificationPermissions, push]
  );

  const onDark = useCallback(
    (value) => {
      if (value) {
        setDark(true);
        setMode("dark");
        setNotif(false);
        setFlowise(false);
        setDb(false);
        clearIf();
        push("testing dark mode feature");
        push("feature: worked (dark mode ON)");
      } else {
        setDark(false);
        setMode("light");
        clearIf();
        push("dark mode OFF");
      }
    },
    [clearIf, push, setMode]
  );

  const onFlowise = useCallback(
    async (value) => {
      setFlowise(value);
      if (!value) return;
      clearIf();
      push("testing flowise feature");
      const question = "hi";
      push(`request -> ${question}`);
      try {
        const reply = await sendToFlowise(question);
        const text = typeof reply === "string" ? reply : JSON.stringify(reply);
        push("response: true");
        push(`user: ${question}`);
        push(`bot: ${text}`);
        push(`time: ${new Date().toISOString()}`);
        push("feature: worked");
      } catch (error) {
        push("response: false");
        push(`error: ${error?.message || error}`);
        push("feature: didn't work");
      }
    },
    [clearIf, push]
  );

  const onDb = useCallback(
    async (value) => {
      setDb(value);
      if (!value) return;
      clearIf();
      push("testing database feature");
      if (!featureFlags.hasDatabase) {
        push("feature: didn't work (firebase not ready)");
        return;
      }
      push("feature: worked");
    },
    [clearIf, featureFlags.hasDatabase, push]
  );

  const handleSendPersonalProduct = useCallback(async () => {
    clearIf();
    const product = pickNextProduct();
    if (!product) {
      push("product notifications: no catalog products available");
      return;
    }
    const categoryTitle =
      product.category === "smartphone" ? "Smartphone" : product.category === "laptop" ? "Laptop" : "Product";
    push(`product notifications: manual trigger -> ${categoryTitle}: ${product.title}`);
    const permission = await ensureNotificationPermissions();
    if (permission.simulated) {
      push("product notifications: simulated manual notification (Expo Go)");
      const subtitle = product.subtitle ?? "Check PennyWise for details";
      Alert.alert(
        product.title,
        `${subtitle}\n\nExpo Go preview: build a development client to see real notifications.`
      );
      return;
    }
    if (permission.error) {
      push(`product notifications: failed to send (${permission.error?.message || permission.error})`);
      return;
    }
    if (!permission.granted) {
      push("product notifications: permission denied");
      return;
    }
    try {
      const notifications = permission.module ?? notificationsModuleRef.current;
      await notifications.scheduleNotificationAsync({
        content: buildProductNotificationContent(product),
        trigger: null,
      });
      push("product notifications: manual notification scheduled");
    } catch (error) {
      push(`product notifications: failed to send (${error?.message || error})`);
    }
  }, [buildProductNotificationContent, clearIf, ensureNotificationPermissions, pickNextProduct, push]);

  // TODO(wishlist): Demo wishlist actions disabled.
  // const extrasAvailable = useMemo(
  //   () => extraProducts.filter((product) => !contains(product.id)),
  //   [contains, extraProducts]
  // );

  // const extrasActive = useMemo(
  //   () => extraProducts.some((product) => contains(product.id)),
  //   [contains, extraProducts]
  // );

  // const handleAddExtraProduct = useCallback(() => {
  //   const added = addRandomExtras();
  //   if (!added) {
  //     push("wishlist: no additional demo products left to add");
  //     return;
  //   }
  //   push(`wishlist: added demo product (${added.name})`);
  // }, [addRandomExtras, push]);

  // const handleClearExtras = useCallback(() => {
  //   if (!extrasActive) {
  //     push("wishlist: no demo products to clear");
  //     return;
  //   }
  //   Alert.alert("Clear demo products", "Remove recently added wishlist demo products?", [
  //     { text: "Cancel", style: "cancel" },
  //     {
  //       text: "Remove",
  //       style: "destructive",
  //       onPress: () => {
  //         clearExtras();
  //         push("wishlist: cleared demo products");
  //       },
  //     },
  //   ]);
  // }, [clearExtras, extrasActive, push]);

  // const onWishlist = useCallback(
  //   (value) => {
  //     setWishlist(value);
  //     clearIf();
  //     if (value) {
  //       addWishlistItem(wishlistTestItem);
  //       push("wishlist: added test product");
  //     } else {
  //       clearExtras();
  //       clearWishlist();
  //       push("wishlist: removed test product");
  //     }
  //   },
  //   [addWishlistItem, clearExtras, clearIf, clearWishlist, push, wishlistTestItem]
  // );

  const darkStyles = isDark ? stylesDark : stylesLight;

  return (
    <View style={[styles.container, darkStyles.container]}>
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              opacity: pressed ? 0.85 : 1,
              backgroundColor: isDark ? "#1F2937" : "#E5E7EB",
            },
          ]}
        >
          <Feather name="chevron-left" size={20} color={isDark ? "#f0f0f0" : "#111"} />
        </Pressable>
        <Text style={[styles.title, darkStyles.title]}>Developer Tools</Text>
        <View style={styles.headerSpacer} />
      </View>

      <Row label="Test Notification" value={togNotif} onValueChange={onNotif} dark={isDark} />
      <Row label="Test Notification Products" value={togNotifProducts} onValueChange={onNotifProducts} dark={isDark} />
      {togNotifProducts && (
        <View style={styles.actionRow}>
          <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Personal Notification</Text>
          <View style={styles.actionButtons}>
            <Pressable
              onPress={handleSendPersonalProduct}
              style={({ pressed }) => [
                styles.actionBtn,
                { backgroundColor: isDark ? "#1F2937" : "#E5E7EB", borderColor: isDark ? "#1F2937" : "#E5E7EB" },
                pressed && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Send a manual product notification"
            >
              <Text style={[styles.actionBtnText, { color: isDark ? "#F9FAFB" : "#111827" }]}>Send</Text>
            </Pressable>
          </View>
        </View>
      )}
      <Row label="Test Dark Mode (exclusive)" value={togDark} onValueChange={onDark} dark={isDark} />
      <Row label="Test Flowise" value={togFlowise} onValueChange={onFlowise} dark={isDark} />
      <Row label="Test Database" value={togDb} onValueChange={onDb} dark={isDark} />
      {/* TODO(wishlist): UI intentionally disabled. Real wishlist now uses Firestore. */}
      {/* <Row label="Test Wishlist" value={togWishlist} onValueChange={onWishlist} dark={isDark} /> */}
      {/* {togWishlist && (
        <View style={styles.actionRow}>
          <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>Add Products</Text>
          <View style={styles.actionButtons}>
            <Pressable
              onPress={handleAddExtraProduct}
              disabled={extrasAvailable.length === 0}
              style={({ pressed }) => [
                styles.actionBtn,
                { backgroundColor: isDark ? "#1F2937" : "#E5E7EB", borderColor: isDark ? "#1F2937" : "#E5E7EB" },
                extrasAvailable.length === 0 && styles.actionBtnDisabled,
                pressed && extrasAvailable.length > 0 && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Add demo wishlist product"
            >
              <Text style={[styles.actionBtnText, { color: isDark ? "#F9FAFB" : "#111827" }]}>Add</Text>
            </Pressable>
            <Pressable
              onPress={handleClearExtras}
              disabled={!extrasActive}
              style={({ pressed }) => [
                styles.actionBtn,
                styles.actionBtnRight,
                !extrasActive
                  ? { backgroundColor: isDark ? "#1F2937" : "#E5E7EB", borderColor: isDark ? "#1F2937" : "#E5E7EB" }
                  : { backgroundColor: "#DC2626", borderColor: "#DC2626" },
                !extrasActive && styles.actionBtnDisabled,
                pressed && extrasActive && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Clear demo wishlist products"
            >
              <Text style={[styles.actionBtnText, { color: extrasActive ? "#FFFFFF" : isDark ? "#F9FAFB" : "#111827" }]}>Clear</Text>
            </Pressable>
          </View>
        </View>
      )} */}
      <Row
        label="Results (don't clear logs)"
        value={resultsMode}
        onValueChange={setResults}
        dark={isDark}
      />

      <Text style={[styles.section, darkStyles.section]}>Terminal</Text>
      <View style={styles.terminal}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.terminalInner}>
          {logs.map((log, index) => (
            <Text key={`log-${index}`} style={styles.line} selectable>
              {log}
            </Text>
          ))}
        </ScrollView>
      </View>

      <Pressable onPress={() => setLogs([])} style={styles.clearBtn}>
        <Text style={styles.clearText}>Clear</Text>
      </Pressable>
    </View>
  );
}

function Row({ label, value, onValueChange, dark }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, dark ? styles.labelDark : styles.labelLight]}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  headerSpacer: { width: 40, height: 40 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  section: { marginTop: 16, fontSize: 16, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  label: { fontSize: 16 },
  labelLight: { color: "#222" },
  labelDark: { color: "#f0f0f0" },
  actionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  actionButtons: { flexDirection: "row" },
  actionBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  actionBtnRight: { marginLeft: 12 },
  actionBtnText: { fontSize: 13, fontWeight: "600" },
  actionBtnDisabled: { opacity: 0.35 },
  terminal: {
    flex: 1,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#444",
    backgroundColor: "#2b2b2b",
  },
  terminalInner: { padding: 10 },
  line: { fontFamily: "monospace", color: "#e6e6e6", fontSize: 12, lineHeight: 16 },
  clearBtn: {
    alignSelf: "flex-end",
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#444",
  },
  clearText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});

const stylesLight = StyleSheet.create({
  container: { backgroundColor: "#fff" },
  title: { color: "#111" },
  section: { color: "#222" },
});

const stylesDark = StyleSheet.create({
  container: { backgroundColor: "#121212" },
  title: { color: "#f0f0f0" },
  section: { color: "#f0f0f0" },
});

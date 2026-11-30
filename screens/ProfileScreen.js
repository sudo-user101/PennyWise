import React, { useCallback, useMemo, useRef } from "react";
const nameFromEmail = (email) => {
  if (!email || typeof email !== "string") return "";
  const base = email.split("@")[0];
  // Replace dots/underscores/dashes with spaces and Title-Case each word
  return base
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
};
import { SafeAreaView, View, Text, StyleSheet, Pressable, Dimensions, BackHandler } from "react-native";
import { Feather, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, CommonActions } from "@react-navigation/native";
import { useAuth } from "../src/state/AuthContext";
import { useUser } from "../state/userStore";
import { useThemeMode } from "../src/state/ThemeContext";
import HeaderBand from "../components/HeaderBand";
import AvatarPicker from "../components/AvatarPicker";
import { signOut as firebaseSignOut } from "firebase/auth";
import { auth, db } from "../firebase_config";
import { doc, getDoc } from "firebase/firestore";

const { width: W } = Dimensions.get("window");
const GREEN = "#22C55E";
const TEXT = "#111827";
const MUTED = "#6B7280";
const HEADER_MIN = 120;
const HEADER_MAX = 200;
const HEADER_H = Math.min(Math.max(Math.round(W * 0.32), HEADER_MIN), HEADER_MAX);
function safeTop(insetsTop) {
  return Math.max(insetsTop ?? 0, 16);
}

export default function ProfileScreen({ navigation }) {
  const { profile, resetProfile } = useUser();
  const { user: authUser, role, loading, guestSession, setGuestSession } = useAuth();
  const { mode, setMode } = useThemeMode();
  const [dbName, setDbName] = React.useState(null);

  // Load name from Firestore: users/{uid}.name preferred
  const loadName = React.useCallback(async () => {
    if (!authUser?.uid) {
      setDbName(null);
      return;
    }
    try {
      const userSnap = await getDoc(doc(db, "users", authUser.uid));
      const data = userSnap.exists() ? userSnap.data() || {} : {};
      const name = (data.name || "").toString().trim();
      setDbName(name || null);
    } catch (e) {
      if (typeof __DEV__ !== "undefined" && __DEV__) {
        // eslint-disable-next-line no-console
        console.log("[profile] name fetch error:", e?.message || e);
      }
      setDbName(null);
    }
  }, [authUser?.uid]);

  React.useEffect(() => {
    loadName();
  }, [loadName]);

  useFocusEffect(
    React.useCallback(() => {
      loadName();
    }, [loadName])
  );
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    // eslint-disable-next-line no-console
    console.log(
      "[diag/profile] role:",
      role,
      "user:",
      authUser
        ? { uid: authUser.uid, email: authUser.email, displayName: authUser.displayName }
        : null
    );
  }
  const isGuest = role === "guest";
  const isAdmin = role === "admin";
  // Helper to ignore placeholder-y values
  const isPlaceholder = (v) => !v || v.trim().length === 0 || v.trim().toLowerCase() === "guest";
  const resolvedProfileName = !isPlaceholder(profile?.name) ? profile.name.trim() : "";
  const resolvedAuthDisplay = !isPlaceholder(authUser?.displayName) ? authUser.displayName.trim() : "";

  const greetingName =
    role === "guest"
      ? "Guest"
      : dbName ||
        resolvedProfileName ||
        resolvedAuthDisplay ||
        nameFromEmail(authUser?.email) ||
        "there";
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const topSafe = safeTop(insets.top);
  const isNavigatingRef = useRef(false);
  const isDark = mode === "dark";
  const palette = useMemo(
    () => ({
      background: isDark ? "#0F1115" : "#FFFFFF",
      card: isDark ? "#111827" : "#FFFFFF",
      text: isDark ? "#F9FAFB" : TEXT,
      muted: isDark ? "#9CA3AF" : MUTED,
      chip: isDark ? "#1F2937" : "#F3F4F6",
      border: isDark ? "#1F2937" : "#E5E7EB",
      avatarBg: isDark ? "#1F2937" : "#E5E7EB",
      badgeBg: "#111827",
    }),
    [isDark]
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
      <HeaderBand height={HEADER_H} dark={isDark} />
      <View pointerEvents="box-none" style={styles.overlay}>
        <Pressable
          accessibilityLabel="Back"
          accessibilityRole="button"
          hitSlop={10}
          onPress={goHomeSafe}
          style={[styles.backChip(topSafe), { backgroundColor: palette.chip }]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>
      </View>
      {/* CONTENT */}
      <View style={styles.content}>
        {/* Avatar + badge */}
        <View style={styles.avatarWrap}>
          <AvatarPicker
            size={118}
            placeholderInitial={greetingName?.slice?.(0, 1) || "?"}
            backgroundColor={palette.avatarBg}
            badgeColor={palette.badgeBg}
            iconColor="#FFFFFF"
            disabled={role === "guest"}
            disabledMessage="Create an account to upload a profile photo."
            userId={authUser?.uid || null}
          />
        </View>
        <Text style={[styles.greeting, { color: palette.text }]}>
          {isGuest ? "Hi Guest" : `Hi, ${greetingName}!`}
        </Text>

        {/* Rows */}
        <View style={[styles.list, { backgroundColor: palette.card, borderColor: palette.border }]}>
          {!isGuest && (
            <Row
              icon={<Ionicons name="person-outline" size={20} color={palette.text} />}
              label="Manage Account"
              onPress={() => navigation.navigate("ManageAccount")}
              palette={palette}
            />
          )}
          {!isGuest && (
            <Row
              icon={<MaterialIcons name="favorite-border" size={20} color={palette.text} />}
              label="Wishlist"
              onPress={() => navigation.navigate("Wishlist")}
              palette={palette}
            />
          )}
          <Row
            icon={<Ionicons name="settings-outline" size={20} color={palette.text} />}
            label="Settings"
            onPress={() => navigation.navigate("AppSettings")}
            palette={palette}
          />
        </View>

        <View style={{ flex: 1 }} />

        {isGuest && (
          <Pressable
            style={styles.signOut}
            onPress={() => navigation.navigate("Register")}
            accessibilityLabel="Create account"
          >
            <Text style={styles.signOutText}>Create Account</Text>
          </Pressable>
        )}

        <Pressable
          style={styles.signOut}
          onPress={async () => {
            if (guestSession) {
              resetProfile();
              setMode("light");
              setGuestSession(false);
              return;
            }
            if (authUser) {
              try {
                await firebaseSignOut(auth);
              } catch (error) {
                if (__DEV__) {
                  // eslint-disable-next-line no-console
                  console.log("[profile] sign out error:", error?.message || error);
                }
              }
            }
            resetProfile();
            setMode("light");
            navigation.reset({ index: 0, routes: [{ name: "Tabs" }] });
          }}
          accessibilityLabel="Sign out"
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Row({ icon, label, onPress, palette }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: palette.border, backgroundColor: palette.card },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.rowLeft}>
        {icon}
        <Text style={[styles.rowLabel, { color: palette.text }]}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={palette.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" },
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
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  avatarWrap: { alignItems: "center", marginTop: 12 },
  greeting: {
    textAlign: "center",
    marginTop: 14,
    fontSize: 22,
    fontWeight: "700",
    color: TEXT,
  },
  list: { marginTop: 26, borderRadius: 12, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  row: {
    height: 54,
    paddingHorizontal: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: "transparent",
  },
  rowLeft: { flexDirection: "row", alignItems: "center" },
  rowLabel: { marginLeft: 12, fontSize: 16 },
  signOut: {
    alignSelf: "center",
    width: "100%",
    backgroundColor: GREEN,
    height: 52,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  signOutText: { color: "#fff", fontSize: 16, fontWeight: "800", letterSpacing: 0.5 },
});

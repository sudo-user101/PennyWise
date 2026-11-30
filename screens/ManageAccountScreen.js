import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../src/state/AuthContext";
import { useUser } from "../state/userStore";
import { useThemeMode } from "../src/state/ThemeContext";

import { auth, db } from "../firebase_config";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  updateProfile as updateAuthProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";

// BACKEND HOOK: import API client / base URL / auth here when wiring server calls.

const NAME_REGEX = /^[A-Za-z][A-Za-z .'-]{1,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const LOGO_MIN = 160;
const LOGO_MAX = 220;
const LOGO_RATIO = 3.26;
const { width: SCREEN_W } = Dimensions.get("window");
const BRAND_BG = require("../assets/backgrounds/homeCircles.png");
const DECOR_SIZE = Math.max(200, Math.min(SCREEN_W * 0.65, 240));

const titleCase = (value) =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

export default function ManageAccountScreen({ navigation }) {
  const { role, loading, user: authUser } = useAuth();
  useEffect(() => {
    if (!loading && role === "guest") {
      navigation.replace("Tabs");
    }
  }, [loading, role, navigation]);
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const { profile, updateProfile } = useUser();
  const { mode } = useThemeMode();

  const [dbName, setDbName] = useState(null);
  const [dbEmail, setDbEmail] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!authUser?.uid) {
        if (!cancelled) {
          setDbName(null);
          setDbEmail(null);
        }
        return;
      }
      try {
        const ref = doc(db, "users", authUser.uid);
        const snap = await getDoc(ref);
        const data = snap.exists() ? snap.data() || {} : {};
        const nameRaw = (data.name || "").toString().trim();
        const name = nameRaw ? titleCase(nameRaw) : "";
        const email = (data.email || "").toString().trim().toLowerCase() || authUser.email || "";
        if (!cancelled) {
          setDbName(name || null);
          setDbEmail(email || null);
        }
        await updateProfile(name ? { name, email } : { email });
      } catch (e) {
        if (__DEV__) console.log("[ManageAccount] profile fetch error:", e?.message || e);
        if (!cancelled) {
          setDbName(null);
          setDbEmail(authUser?.email || null);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [authUser?.uid, authUser?.email, updateProfile]);

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? "#0F1115" : "#FFFFFF",
      surface: mode === "dark" ? "#111827" : "#FFFFFF",
      text: mode === "dark" ? "#F9FAFB" : "#111827",
      muted: mode === "dark" ? "#9CA3AF" : "#6B7280",
      border: mode === "dark" ? "#1F2937" : "#E5E7EB",
      inputBorder: mode === "dark" ? "#1F2937" : "#D1D5DB",
      inputBg: mode === "dark" ? "#0B1220" : "#FFFFFF",
      chipBg: mode === "dark" ? "#1F2937" : "#F3F4F6",
      highlightBg: mode === "dark" ? "#064E3B" : "#E6F9ED",
      highlightText: mode === "dark" ? "#A7F3D0" : "#22C55E",
      error: "#DC2626",
      placeholder: "#9CA3AF",
    }),
    [mode]
  );

  const [showEditName, setShowEditName] = useState(false);
  const [pendingName, setPendingName] = useState(profile.name || "");
  const [nameError, setNameError] = useState("");

  const [showEditEmail, setShowEditEmail] = useState(false);
  const [pendingEmail, setPendingEmail] = useState(profile.email || "");
  const [emailError, setEmailError] = useState("");

  const [showPasswordEditor, setShowPasswordEditor] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentPasswordError, setCurrentPasswordError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const logoWidth = Math.max(LOGO_MIN, Math.min(Math.round(SCREEN_W * 0.48), LOGO_MAX));

  const headerTop = insets.top + 8;
  const headerHeight = insets.top + 64;

  useEffect(() => {
    if (!showEditName) {
      setPendingName((profile.name && profile.name.trim()) || dbName || "");
    }
  }, [profile.name, dbName, showEditName]);

  useEffect(() => {
    if (!showEditEmail) {
      setPendingEmail((profile.email && profile.email.trim()) || dbEmail || "");
    }
  }, [profile.email, dbEmail, showEditEmail]);

  const handleSaveName = useCallback(async () => {
    const trimmed = (pendingName || "").trim();
    if (!NAME_REGEX.test(trimmed)) {
      setNameError("Enter a valid full name");
      return;
    }
    if (!authUser?.uid) {
      setNameError("You must be signed in to update your name.");
      return;
    }
    const normalizedEmail = (dbEmail || authUser.email || "").trim().toLowerCase();
    const formattedName = titleCase(trimmed);
    try {
      const payload = {
        userId: authUser.uid,
        name: formattedName,
        email: normalizedEmail,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, "users", authUser.uid), payload, { merge: true });
      try {
        await updateAuthProfile(authUser, { displayName: formattedName });
      } catch (profileError) {
        if (__DEV__) {
          console.log("[ManageAccount] auth profile update failed:", profileError?.message || profileError);
        }
      }
      await updateProfile({ name: formattedName, email: normalizedEmail });
      setDbName(formattedName);
      setPendingName(formattedName);
      setShowEditName(false);
      setNameError("");
      Alert.alert("Saved", "Your name was updated.");
    } catch (error) {
      if (__DEV__) console.log("[ManageAccount] name update error:", error?.message || error);
      setNameError("Couldn't update name. Try again.");
    }
  }, [pendingName, authUser?.uid, authUser?.email, dbEmail, updateProfile]);

  const handleSaveEmail = useCallback(async () => {
    const sanitized = (pendingEmail || "").trim().toLowerCase();
    if (!EMAIL_REGEX.test(sanitized)) {
      setEmailError("Enter a valid email address");
      return;
    }
    if (!authUser?.uid) {
      setEmailError("You must be signed in to update your email.");
      return;
    }
    try {
      const currentNameRaw = (dbName || pendingName || profile.name || "").trim();
      const currentName = currentNameRaw ? titleCase(currentNameRaw) : "";
      const payload = {
        userId: authUser.uid,
        email: sanitized,
        updatedAt: serverTimestamp(),
      };
      if (currentName) payload.name = currentName;
      await setDoc(doc(db, "users", authUser.uid), payload, { merge: true });
      const updates = { email: sanitized };
      if (currentName) updates.name = currentName;
      await updateProfile(updates);
      setDbEmail(sanitized);
      setPendingEmail(sanitized);
      setShowEditEmail(false);
      setEmailError("");
      Alert.alert("Saved", "Your email was updated.");
    } catch (error) {
      if (__DEV__) console.log("[ManageAccount] email update error:", error?.message || error);
      setEmailError("Couldn't update email. Try again.");
    }
  }, [pendingEmail, authUser?.uid, dbName, pendingName, profile.name, updateProfile]);

  const handleSavePassword = useCallback(async () => {
    let hasError = false;

    if (!currentPassword.trim()) {
      setCurrentPasswordError("Enter your current password");
      hasError = true;
    } else {
      setCurrentPasswordError("");
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      setNewPasswordError("New password must be 8+ chars and include letters & numbers");
      hasError = true;
    } else {
      setNewPasswordError("");
    }

    if (newPassword !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      hasError = true;
    } else {
      setConfirmPasswordError("");
    }

    if (hasError) {
      return;
    }

    if (!authUser?.email) {
      Alert.alert("Error", "You must be signed in to change your password.");
      return;
    }

    try {
      // Re-authenticate user before changing password (Firebase security requirement)
      const credential = EmailAuthProvider.credential(authUser.email, currentPassword);
      await reauthenticateWithCredential(authUser, credential);

      // Update password in Firebase Authentication
      await updatePassword(authUser, newPassword);

      // Clear fields and close editor
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordEditor(false);
      Alert.alert("Success", "Your password has been updated successfully.");
    } catch (error) {
      if (__DEV__) {
        console.log("[ManageAccount] password update error:", error?.message || error);
      }

      // Handle specific Firebase errors
      if (error.code === "auth/wrong-password") {
        setCurrentPasswordError("Current password is incorrect");
      } else if (error.code === "auth/too-many-requests") {
        Alert.alert("Error", "Too many attempts. Please try again later.");
      } else if (error.code === "auth/requires-recent-login") {
        Alert.alert("Error", "Please sign out and sign back in before changing your password.");
      } else {
        Alert.alert("Error", "Failed to update password. Please try again.");
      }
    }
  }, [currentPassword, newPassword, confirmPassword, authUser]);

  const handleCancelName = useCallback(() => {
    setPendingName((profile.name && profile.name.trim()) || dbName || "");
    setNameError("");
    setShowEditName(false);
  }, [profile.name, dbName]);

  const handleCancelEmail = useCallback(() => {
    setPendingEmail((profile.email && profile.email.trim()) || dbEmail || "");
    setEmailError("");
    setShowEditEmail(false);
  }, [profile.email, dbEmail]);

  const handleCancelPassword = useCallback(() => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setCurrentPasswordError("");
    setNewPasswordError("");
    setConfirmPasswordError("");
    setShowPasswordEditor(false);
  }, []);

  const renderPasswordField = useCallback(
    (props) => {
      const { label, value, onChangeText, secureTextEntry, onToggleVisibility, error } = props;
      return (
        <View style={styles.passwordField}>
          <View
            style={[
              styles.passwordInputWrap,
              { borderColor: palette.inputBorder, backgroundColor: palette.inputBg },
            ]}
          >
            <TextInput
              value={value}
              onChangeText={onChangeText}
              placeholder={label}
              secureTextEntry={secureTextEntry}
              style={[styles.passwordTextInput, { color: palette.text }]}
              placeholderTextColor={palette.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={secureTextEntry ? "Show password" : "Hide password"}
              onPress={onToggleVisibility}
              hitSlop={8}
            >
              <Ionicons name={secureTextEntry ? "eye-off" : "eye"} size={18} color={palette.muted} />
            </Pressable>
          </View>
          {error ? <Text style={[styles.errorText, { color: palette.error }]}>{error}</Text> : null}
        </View>
      );
    },
    [palette]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <Image
        source={BRAND_BG}
        pointerEvents="none"
        resizeMode="contain"
        style={[styles.brandBg, { opacity: mode === "dark" ? 0.35 : 1 }]}
      />
      <View
        style={[
          styles.header,
          {
            paddingTop: headerTop,
            height: headerHeight,
            backgroundColor: palette.background,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={({ pressed }) => [
            styles.backButton,
            {
              top: headerTop,
              opacity: pressed ? 0.85 : 1,
              backgroundColor: palette.chipBg,
            },
          ]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: palette.text }]}>Manage Account</Text>
        <View style={[styles.headerSpacer, { top: headerTop }]} />
      </View>

      <ScrollView
        style={[styles.scroll, { backgroundColor: palette.surface }]}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.section, { backgroundColor: palette.surface }]}>
          <Row
            label="Full name"
            value={(profile.name && profile.name.trim()) || dbName || "Guest"}
            onPress={() => {
              if (showEditName) {
                handleCancelName();
              } else {
                setPendingName((profile.name && profile.name.trim()) || dbName || "");
                setNameError("");
                setShowEditName(true);
              }
            }}
            palette={palette}
          />
          {showEditName && (
            <View style={[styles.editorBlock, { borderBottomColor: palette.border }]}>
              <TextInput
                value={pendingName}
                onChangeText={(text) => {
                  setPendingName(text);
                  if (nameError) {
                    setNameError("");
                  }
                }}
                placeholder="Enter full name"
                placeholderTextColor={palette.placeholder}
                style={[
                  styles.input,
                  { borderColor: palette.inputBorder, backgroundColor: palette.inputBg, color: palette.text },
                ]}
              />
              {nameError ? <Text style={[styles.errorText, { color: palette.error }]}>{nameError}</Text> : null}
              <View style={styles.editorActions}>
                <Pressable
                  style={[styles.secondaryBtn, { backgroundColor: palette.chipBg }]}
                  onPress={handleCancelName}
                >
                  <Text style={[styles.secondaryBtnText, { color: palette.text }]}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.primaryBtn} onPress={handleSaveName}>
                  <Text style={styles.primaryBtnText}>Save</Text>
                </Pressable>
              </View>
            </View>
          )}

          <Row
            label="Email"
            value={(profile.email && profile.email.trim()) || dbEmail || "Add email"}
            onPress={() => {
              if (showEditEmail) {
                handleCancelEmail();
              } else {
                setPendingEmail((profile.email && profile.email.trim()) || dbEmail || "");
                setEmailError("");
                setShowEditEmail(true);
              }
            }}
            palette={palette}
          />
          {showEditEmail && (
            <View style={[styles.editorBlock, { borderBottomColor: palette.border }]}>
              <TextInput
                value={pendingEmail}
                onChangeText={(text) => {
                  setPendingEmail(text);
                  if (emailError) {
                    setEmailError("");
                  }
                }}
                placeholder="Enter email"
                placeholderTextColor={palette.placeholder}
                style={[
                  styles.input,
                  { borderColor: palette.inputBorder, backgroundColor: palette.inputBg, color: palette.text },
                ]}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              {emailError ? <Text style={[styles.errorText, { color: palette.error }]}>{emailError}</Text> : null}
              <View style={styles.editorActions}>
                <Pressable
                  style={[styles.secondaryBtn, { backgroundColor: palette.chipBg }]}
                  onPress={handleCancelEmail}
                >
                  <Text style={[styles.secondaryBtnText, { color: palette.text }]}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.primaryBtn} onPress={handleSaveEmail}>
                  <Text style={styles.primaryBtnText}>Save</Text>
                </Pressable>
              </View>
            </View>
          )}

          <Row
            label="Password"
            value="••••••••"
            onPress={() => {
              if (showPasswordEditor) {
                handleCancelPassword();
              } else {
                setCurrentPasswordError("");
                setNewPasswordError("");
                setConfirmPasswordError("");
                setShowPasswordEditor(true);
              }
            }}
            palette={palette}
          />
          {showPasswordEditor && (
            <View style={[styles.editorBlock, { borderBottomColor: palette.border }]}>
              {renderPasswordField({
                label: "Current password",
                value: currentPassword,
                onChangeText: setCurrentPassword,
                secureTextEntry: !showCurrentPassword,
                onToggleVisibility: () => setShowCurrentPassword((prev) => !prev),
                error: currentPasswordError,
              })}
              {renderPasswordField({
                label: "New password",
                value: newPassword,
                onChangeText: setNewPassword,
                secureTextEntry: !showNewPassword,
                onToggleVisibility: () => setShowNewPassword((prev) => !prev),
                error: newPasswordError,
              })}
              {renderPasswordField({
                label: "Confirm new password",
                value: confirmPassword,
                onChangeText: setConfirmPassword,
                secureTextEntry: !showConfirmPassword,
                onToggleVisibility: () => setShowConfirmPassword((prev) => !prev),
                error: confirmPasswordError,
              })}
              <View style={styles.editorActions}>
                <Pressable
                  style={[styles.secondaryBtn, { backgroundColor: palette.chipBg }]}
                  onPress={handleCancelPassword}
                >
                  <Text style={[styles.secondaryBtnText, { color: palette.text }]}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.primaryBtn} onPress={handleSavePassword}>
                  <Text style={styles.primaryBtnText}>Save</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        <View style={[styles.logoWrap, { backgroundColor: palette.surface }]}>
          <Image
            source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
            resizeMode="contain"
            style={{ width: logoWidth, height: logoWidth / LOGO_RATIO }}
            accessible
            accessibilityRole="image"
            accessibilityLabel="Pennywise logo"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, onPress, palette }) {
  return (
    <View style={[styles.rowContainer, { borderBottomColor: palette.border }]}>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: palette.muted }]}>{label}</Text>
        <Text style={[styles.rowValue, { color: palette.text }]}>{value}</Text>
      </View>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        hitSlop={10}
        style={({ pressed }) => [
          styles.changeButton,
          { backgroundColor: palette.highlightBg },
          pressed && { opacity: 0.85 },
        ]}
      >
        <Text style={[styles.changeButtonText, { color: palette.highlightText }]}>Change</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" },
  brandBg: {
    position: "absolute",
    width: DECOR_SIZE,
    height: DECOR_SIZE,
    top: 0,
    left: 0,
  },
  header: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
    backgroundColor: "transparent",
  },
  backButton: {
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  headerTitle: { fontSize: 17, fontWeight: "600", color: "#111827" },
  headerSpacer: { position: "absolute", right: 12, width: 40, height: 40 },
  scroll: { flex: 1 },
  section: { paddingHorizontal: 20, paddingTop: 24 },
  rowContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  rowContent: { flex: 1, marginRight: 12 },
  rowLabel: { fontSize: 14, color: "#6B7280", marginBottom: 4 },
  rowValue: { fontSize: 16, color: "#111827", fontWeight: "600" },
  changeButton: {
    backgroundColor: "transparent",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  changeButtonText: { color: "#22C55E", fontWeight: "700", fontSize: 13 },
  editorBlock: { paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "transparent" },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#111827",
  },
  editorActions: { flexDirection: "row", justifyContent: "flex-end", marginTop: 12 },
  primaryBtn: {
    backgroundColor: "#2EBB63",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginLeft: 12,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700" },
  secondaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "transparent",
  },
  secondaryBtnText: { color: "#111827", fontWeight: "600" },
  errorText: { marginTop: 8, color: "#DC2626", fontSize: 13 },
  passwordField: { marginTop: 12 },
  passwordInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  passwordTextInput: {
    flex: 1,
    fontSize: 15,
    color: "#111827",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  toggleCaption: { marginTop: 4, fontSize: 13, color: "#6B7280", maxWidth: 220 },
  logoWrap: { alignItems: "center", marginTop: 48 },
});

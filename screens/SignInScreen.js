import React, { useState, useLayoutEffect } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Image, ScrollView, Dimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { createUserWithEmailAndPassword, signInAnonymously, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase_config";
import { resetGuestCount } from "../src/state/GuestLimit";
import topLeft from "../assets/backgrounds/topLeftCircleReg.png";
import bottomCircles from "../assets/backgrounds/bottomCircles.png";

const { width: W, height: H } = Dimensions.get("window");
const topSize = Math.round(W * 0.45);
const bottomMeta = Image.resolveAssetSource(bottomCircles);
const bottomRatio = bottomMeta.width / bottomMeta.height;
const bottomSize = { width: "100%", height: Math.round(W / bottomRatio) };

export default function RegisterScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const handleCreate = async () => {
    const cleanName = (name || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();
    setError("");
    if (!cleanName || !cleanEmail || !password || !confirm) {
      setError("Fill in all fields.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const credentials = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const { user } = credentials;

      await updateProfile(user, { displayName: cleanName }).catch(() => {});

      await setDoc(
        doc(db, "users", user.uid),
        {
          userId: user.uid,
          name: cleanName,
          email: cleanEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      navigation.navigate("AccessSuccessModal", { next: "TabsHome" });
    } catch (err) {
      const message = err?.message || "Couldn't create account.";
      setError(message);
      navigation.navigate("AuthErrorModal", { message });
    } finally {
      setLoading(false);
    }
  };

  const handleContinueGuest = async () => {
    if (guestLoading || loading) {
      return;
    }
    setError("");
    setGuestLoading(true);
    try {
      await resetGuestCount();
      const cred = await signInAnonymously(auth);
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.log("[Register] guest session:", cred.user?.uid);
      }
    } catch (err) {
      const message = err?.message || "Couldn't start guest session.";
      setError(message);
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View pointerEvents="none" style={[styles.topLeft, { width: topSize, height: topSize }]}>
        <Image source={topLeft} style={styles.topLeftImage} />
      </View>
      <View pointerEvents="none" style={[styles.bottom, bottomSize, { bottom: -insets.bottom }]}>
        <Image source={bottomCircles} style={styles.bottomImage} />
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 48 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={{ position: "absolute", top: 20, left: 20, zIndex: 2 }}
            hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </Pressable>
          <Text style={styles.welcome}>Welcome to Pennywise!</Text>
          <Text style={styles.subtext}>Lets help you check the difference in prices</Text>

          <View style={styles.form}>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Full name"
                value={name}
                onChangeText={setName}
                editable={!loading}
              />
              <Ionicons name="person-outline" size={20} color="#A3A3A3" style={styles.icon} />
            </View>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={(text) => setEmail((text || "").toLowerCase())}
                editable={!loading}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <Ionicons name="mail-outline" size={20} color="#A3A3A3" style={styles.icon} />
            </View>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
              />
              <Ionicons name="lock-closed-outline" size={20} color="#A3A3A3" style={styles.icon} />
            </View>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Confirm password"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                editable={!loading}
              />
              <Ionicons name="lock-closed-outline" size={20} color="#A3A3A3" style={styles.icon} />
            </View>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || loading) && styles.primaryBtnPressed,
              ]}
              onPress={handleCreate}
              disabled={loading}
            >
              <Text style={styles.primaryText}>{loading ? "Creating..." : "Sign Up"}</Text>
            </Pressable>

            <View style={styles.bottomRow}>
              <Text style={styles.haveAccount}>Already have an account? </Text>
              <Pressable onPress={() => navigation.navigate("Login")}>
                <Text style={styles.link}>Sign in</Text>
              </Pressable>
            </View>

            <Pressable
              style={[
                styles.guestBtn,
                (guestLoading || loading) && styles.guestBtnDisabled,
              ]}
              disabled={guestLoading || loading}
              onPress={handleContinueGuest}
            >
              <Text style={styles.guestText}>{guestLoading ? "Starting..." : "Continue as Guest"}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF", position: "relative" },
  scroll: { flex: 1, zIndex: 2 },
  scrollContent: { flexGrow: 1, alignItems: "center" },
  container: {
    width: "100%",
    maxWidth: 600,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 32,
    alignSelf: "center",
  },
  topLeft: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 1,
  },
  topLeftImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },
  bottom: {
    position: "absolute",
    left: 0,
    bottom: 0,
    zIndex: 1,
    width: "100%",
  },
  bottomImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  welcome: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    marginTop: H * 0.12,
    textAlign: "center",
  },
  subtext: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 28,
    textAlign: "center",
  },
  form: {
    width: "100%",
    maxWidth: 460,
    justifyContent: "center",
    alignSelf: "center",
    marginTop: H * 0.08,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
  },
  icon: { marginLeft: 8 },
  primaryBtn: {
    backgroundColor: "#22C55E",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  primaryBtnPressed: { opacity: 0.9 },
  primaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
  error: { color: "#DC2626", textAlign: "center", marginBottom: 8 },
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: 12 },
  haveAccount: { color: "#6B7280" },
  link: { color: "#16A34A", fontWeight: "600" },
  guestBtn: {
    backgroundColor: "#E7F7EC",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 18,
  },
  guestBtnDisabled: { opacity: 0.7 },
  guestText: { color: "#16A34A", fontWeight: "700", fontSize: 15 },
});

import React, { useRef, useState } from "react";
import { StatusBar, View, Text, TextInput, Pressable, StyleSheet, Image, Dimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase_config";
import topLeft from "../assets/backgrounds/topLeftCircleReg.png";
import bottomCircles from "../assets/backgrounds/bottomCircles.png";

const { width: W, height: H } = Dimensions.get("window");
const topSize = Math.round(W * 0.45);
const bottomMeta = Image.resolveAssetSource(bottomCircles);
const bottomRatio = bottomMeta.width / bottomMeta.height;
const bottomSize = { width: "100%", height: Math.round(W / bottomRatio) };

function prettyAuthError(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Incorrect email or password.";
    case "auth/invalid-email":
      return "That email address looks invalid.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
      return "No account found for that email.";
    case "auth/network-request-failed":
      return "Network error. Check your connection.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait and try again.";
    default:
      return error?.message || "Couldn't sign in.";
  }
}

export default function LoginScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef(null);

  const handleLogin = async () => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();
    setError("");
    setLoading(true);
    if (!cleanEmail || !cleanPassword) {
      setLoading(false);
      setError("Enter email and password.");
      return;
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      console.log("[Login] signed in:", cred.user?.uid, cleanEmail);
      navigation.navigate("AccessSuccessModal", { next: "TabsHome" });
    } catch (err) {
      const msg = prettyAuthError(err);
      setError(msg);
      navigation.navigate("AuthErrorModal", { message: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <View pointerEvents="none" style={[styles.topLeft, { width: topSize, height: topSize }]}>
        <Image source={topLeft} style={styles.topLeftImage} />
      </View>
      <View pointerEvents="none" style={[styles.bottom, bottomSize, { bottom: -insets.bottom }]}>
        <Image source={bottomCircles} style={styles.bottomImage} />
      </View>
      <View style={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.container}>
          <Image
            source={require("../assets/backgrounds/welcomeBackImg.png")}
            style={styles.hero}
            resizeMode="contain"
          />
      <Text style={styles.title}>Welcome back</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={(text) => setEmail((text || "").toLowerCase())}
        placeholder="Email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus?.()}
        editable={!loading}
      />
      <TextInput
        ref={passwordRef}
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        textContentType="password"
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={handleLogin}
        editable={!loading}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Pressable
        style={({ pressed }) => [
          styles.primaryBtn,
          (pressed || loading) && styles.primaryBtnPressed,
          (!email.trim() || !password.trim() || loading) && styles.primaryBtnDisabled,
        ]}
        onPress={handleLogin}
        disabled={!email.trim() || !password.trim() || loading}
      >
        <Text style={styles.primaryText}>{loading ? "Signing in..." : "Sign In"}</Text>
      </Pressable>
          <Pressable
            style={({ pressed }) => [styles.linkBtn, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate("Register")}
            disabled={loading}
          >
            <Text style={styles.linkText}>Register account</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF", position: "relative" },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    zIndex: 2,
  },
  container: { width: "100%", maxWidth: 560, alignItems: "center", alignSelf: "center" },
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
  title: { fontSize: 22, fontWeight: "700", marginTop: 6, marginBottom: 18, textAlign: "center", color: "#111827" },
  input: {
    width: "100%",
    maxWidth: 560,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#D1D5DB",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: "#FFFFFF",
    alignSelf: "stretch",
  },
  primaryBtn: {
    width: "100%",
    maxWidth: 560,
    backgroundColor: "#22C55E",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
    alignSelf: "stretch",
  },
  primaryBtnPressed: { opacity: 0.9 },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
  linkBtn: { alignItems: "center", marginTop: 18, width: "100%", maxWidth: 560, alignSelf: "stretch" },
  linkText: { color: "#111827", fontWeight: "600" },
  error: { color: "#DC2626", textAlign: "center", marginBottom: 8 },
  hero: {
    width: Math.min(W * 0.72, 420),
    height: Math.min(H * 0.26, 220),
    marginBottom: 8,
  },
});

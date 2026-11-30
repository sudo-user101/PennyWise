import React, { useRef, useState } from "react";
import { StatusBar, View, Text, TextInput, Pressable, StyleSheet, Image, Dimensions, Alert } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth, db } from "../firebase_config";
import { collection, query, where, getDocs } from "firebase/firestore";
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
  const [sendingReset, setSendingReset] = useState(false);
  const passwordRef = useRef(null);

  const handleLogin = async () => {
    if (!auth) {
      setError("Sign-in is unavailable in this build.");
      return;
    }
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

  const handleForgotPassword = async () => {
    if (!auth) {
      setError("Password reset is unavailable in this build.");
      return;
    }
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) {
      Alert.alert("Email Required", "Please enter your email address first.");
      return;
    }
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    setError("");
    setSendingReset(true);
    console.log("[ForgotPassword] Attempting to send reset email to:", cleanEmail);

    try {
      // First, check if user exists in Firestore
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", cleanEmail));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // User not found in database
        console.log("[ForgotPassword] User not found in database:", cleanEmail);
        setSendingReset(false);
        Alert.alert(
          "Account Not Found",
          "We couldn't find an account with this email address. Please create an account first.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Create Account",
              onPress: () => navigation.navigate("Register")
            }
          ]
        );
        return;
      }

      // User exists, send password reset email
      await sendPasswordResetEmail(auth, cleanEmail);
      console.log("[ForgotPassword] Reset email sent successfully to:", cleanEmail);
      Alert.alert(
        "Check Your Email",
        `We've sent a password reset link to ${cleanEmail}. Please check your inbox and follow the instructions to reset your password.`,
        [{ text: "OK" }]
      );
    } catch (err) {
      console.error("[ForgotPassword] Error sending reset email:", err);
      const code = err?.code || "";
      let msg = "Could not send reset email. Please try again.";
      if (code === "auth/invalid-email") {
        msg = "That email address is not valid.";
      } else if (code === "auth/too-many-requests") {
        msg = "Too many attempts. Please wait and try again.";
      } else if (code === "auth/network-request-failed") {
        msg = "Network error. Check your connection.";
      }
      console.log("[ForgotPassword] Error code:", code, "Message:", msg);
      Alert.alert("Password Reset", msg);
    } finally {
      setSendingReset(false);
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
        style={({ pressed }) => [styles.forgotBtn, pressed && { opacity: 0.7 }]}
        onPress={handleForgotPassword}
        disabled={sendingReset || loading}
      >
        <Text style={styles.forgotText}>
          {sendingReset ? "Sending..." : "Forgot password?"}
        </Text>
      </Pressable>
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
  forgotBtn: { alignSelf: "flex-end", paddingVertical: 8, paddingHorizontal: 4, marginBottom: 4 },
  forgotText: { color: "#2563EB", fontWeight: "600", fontSize: 14 },
  hero: {
    width: Math.min(W * 0.72, 420),
    height: Math.min(H * 0.26, 220),
    marginBottom: 8,
  },
});

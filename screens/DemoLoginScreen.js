import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, Pressable, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase_config";

// Friendly messages for common Firebase Auth errors
function prettyAuthError(e) {
  const code = e?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Incorrect email or password.";
    case "auth/invalid-email":
      return "That email address looks invalid.";
    case "auth/user-not-found":
      return "No account found for that email.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    default:
      return e?.message || "Login failed. Please try again.";
  }
}

export default function DemoLoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const passwordRef = React.useRef(null);

  async function handleLogin() {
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
      if (!auth) throw new Error("Auth not initialized");
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      console.log("[DemoLogin] signed in:", cred.user?.uid, cleanEmail);
    } catch (e) {
      const msg = prettyAuthError(e);
      console.log("[DemoLogin] auth error ", e?.code || e?.message || e);
      setError(msg);
      Alert.alert("Sign-in failed", msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Demo Login</Text>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        editable={!loading}
        value={email}
        onChangeText={setEmail}
        returnKeyType="next"
        onSubmitEditing={() => passwordRef?.current?.focus?.()}
      />
      <TextInput
        ref={passwordRef}
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        textContentType="password"
        autoComplete="password"
        editable={!loading}
        value={password}
        onChangeText={setPassword}
        returnKeyType="done"
        onSubmitEditing={handleLogin}
      />
      <Pressable
        onPress={handleLogin}
        disabled={loading || !email.trim() || !password}
        style={({ pressed }) => [
          styles.btn,
          (pressed || loading) && { opacity: 0.9 },
          (loading || !email.trim() || !password) && styles.btnDisabled,
        ]}
      >
        <Text style={styles.btnText}>{loading ? "Signing in..." : "Sign In"}</Text>
      </Pressable>
      <Pressable onPress={() => navigation.navigate("GettingStarted")}
        style={({ pressed }) => [styles.linkBtn, pressed && { opacity: 0.8 }]}>
        <Text style={styles.linkText}>Back</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, alignItems: "stretch", justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 16, textAlign: "center" },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#d1d5db",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  btn: {
    backgroundColor: "#22C55E",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  linkBtn: { alignSelf: "center", marginTop: 12 },
  linkText: { color: "#22C55E", fontWeight: "600" },
  error: { color: "#DC2626", marginBottom: 8, textAlign: "center" },
});

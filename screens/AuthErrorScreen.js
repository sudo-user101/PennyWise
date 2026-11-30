import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function AuthErrorScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const message = route?.params?.message || "Incorrect email or password.";

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>⚠️</Text>
      <Text style={styles.title}>Sign-in failed</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={() => navigation.replace("Login")}
      >
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#FFFFFF",
  },
  emoji: { fontSize: 56, marginBottom: 10 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 10 },
  message: { textAlign: "center", color: "#374151", marginBottom: 24, fontSize: 15 },
  button: {
    backgroundColor: "#111827",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonPressed: { opacity: 0.9 },
  buttonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
});

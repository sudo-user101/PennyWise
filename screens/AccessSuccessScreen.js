import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";

export default function AccessSuccessScreen() {
  const navigation = useNavigation();

  const handleDismiss = () => {
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>✅</Text>
      <Text style={styles.title}>Signed in successfully</Text>
      <Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} onPress={handleDismiss}>
        <Text style={styles.buttonText}>OK</Text>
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
  emoji: { fontSize: 64, marginBottom: 12 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 20 },
  button: {
    backgroundColor: "#22C55E",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonPressed: { opacity: 0.9 },
  buttonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
});

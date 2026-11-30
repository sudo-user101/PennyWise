// screens/GettingStartedScreen.js
import React from "react";
import { StatusBar, StyleSheet, View, Text, Dimensions, Pressable, Image } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { auth } from "../firebase_config";
import { useAuth } from "../src/state/AuthContext";

import topLeft from "../assets/backgrounds/topLeftCircleReg.png";
import bottomCircles from "../assets/backgrounds/bottomCircles.png";

const { width: W, height: H } = Dimensions.get("window");
const topSize = Math.round(W * 0.45);
const bottomMeta = Image.resolveAssetSource(bottomCircles);
const bottomRatio = bottomMeta.width / bottomMeta.height;
const bottomSize = { width: "100%", height: Math.round(W / bottomRatio) };

export default function GettingStartedScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { setGuestSession } = useAuth();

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
        <View style={styles.centerWrap}>
          <Image
            source={require("../assets/backgrounds/LogoGetStarted.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Pressable
          onPress={() => auth ? navigation.navigate("Login") : setGuestSession(true)}
          style={({ pressed }) => [styles.cta, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={styles.ctaText}>Get Started →</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff", position: "relative" },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    zIndex: 2,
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
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: W * 0.78,
    height: H * 0.3,
  },
  cta: {
    alignSelf: "center",
    marginBottom: 36,
  },
  ctaText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#22C55E",
  },
});

// components/HeaderBand.js
// Shared top-left brand overlay band matching Profile screen styling using the homeCircles.png asset
import React from "react";
import { Dimensions, Image, StyleSheet, View } from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");
const BRAND_BG = require("../assets/backgrounds/homeCircles.png");
const DECOR_SIZE = Math.max(200, Math.min(SCREEN_W * 0.65, 240));

export default function HeaderBand({ height, dark, children, style }) {
  return (
    <View pointerEvents="box-none" style={[styles.overlay, style, { height }]}> 
      <Image
        source={BRAND_BG}
        pointerEvents="none"
        resizeMode="contain"
        style={[styles.circles, { opacity: dark ? 0.35 : 1 }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  circles: {
    position: "absolute",
    top: 0,
    left: -2,
    width: DECOR_SIZE,
    height: DECOR_SIZE,
  },
});

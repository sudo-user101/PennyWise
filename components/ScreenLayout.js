function DecorCircles() {
  // Top-left double arcs — tuned to match the screenshot
  const TL_OUTER = W * 0.64; // slightly larger
  const TL_INNER = TL_OUTER * 0.74; // inner arc ratio
// components/ScreenLayout.js — shared screen shell with decor + optional TabBar
import React from "react";
import { SafeAreaView, View, StyleSheet, Dimensions } from "react-native";
import { COLOR } from "../theme/token";
import TabBar from "./TabBar";

const { width: W, height: H } = Dimensions.get("window");

export default function ScreenLayout({ children, showTabs = false, activeTab = "Home", navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <DecorCorners />

      <View style={styles.content}>{children}</View>

      {showTabs ? <TabBar active={activeTab} navigation={navigation} /> : null}
    </SafeAreaView>
  );
}

function DecorCorners() {
  // top-left arcs (two) and bottom cluster similar to app motif
  const TL = W * 0.58;
  const sL = W * 0.50;
  const sM = W * 0.58;
  const sR = W * 0.50;
  const mLeft = W / 2 - sM / 2;
  const lLeft = mLeft - sL * 0.52;
  const rLeft = mLeft + sM * 0.52 - sR * 0.0;
  const bottom = -sM * 0.40;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Top-left double arcs */}
      <View style={[styles.cornerCircle, { left: -TL * 0.66, top: 8, width: TL, height: TL, backgroundColor: COLOR.PRIMARY }]} />
      <View style={[styles.cornerCircle, { left: -TL * 0.22, top: 8, width: TL * 0.75, height: TL * 0.75, backgroundColor: COLOR.PRIMARY_LIGHT }]} />

      {/* Bottom cluster */}
      <View style={[StyleSheet.absoluteFill, { bottom: 0 }]}>
        <View style={[styles.semi, { left: lLeft, bottom, width: sL, height: sL, backgroundColor: COLOR.PRIMARY_LIGHT }]} />
        <View style={[styles.semi, { left: mLeft, bottom: bottom + 4, width: sM, height: sM, backgroundColor: COLOR.PRIMARY_DARK }]} />
        <View style={[styles.semi, { left: rLeft, bottom, width: sR, height: sR, backgroundColor: COLOR.PRIMARY_LIGHT }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLOR.BG },
  content: { flex: 1, paddingHorizontal: 24 },
  cornerCircle: { position: "absolute", borderRadius: 9999 },
  semi: {
    position: "absolute",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
});

  // Bottom cluster: two quarter circles + center semi-circle
  const BOTTOM_H = H * 0.24;
  const BL_SIZE = W * 0.52; // larger quarters
  const BR_SIZE = W * 0.52;
  const BC_SIZE = W * 0.66; // larger center semi-circle

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Top-left outer arc */}
      <View
        style={[
          styles.circle,
          {
            width: TL_OUTER,
            height: TL_OUTER,
            left: -TL_OUTER * 0.18, // push further into the corner
            top: Platform.select({ ios: -6, android: -6, default: -6 }),
            backgroundColor: GREEN,
            borderBottomLeftRadius: 0,
          },
        ]}
      />

      {/* Top-left inner arc (lighter) */}
      <View
        style={[
          styles.circle,
          {
            width: TL_INNER,
            height: TL_INNER,
            left: TL_OUTER * 0.22, // sits inside the outer arc
            top: Platform.select({ ios: -TL_INNER * 0.14, android: -TL_INNER * 0.14, default: -TL_INNER * 0.14 }),
            backgroundColor: GREEN_LIGHT,
            borderBottomLeftRadius: 0,
          },
        ]}
      />

      {/* Bottom cluster container */}
      <View style={[styles.bottomWrap, { height: BOTTOM_H }]}>
        {/* Bottom-left quarter circle */}
        <View
          style={[
            styles.circle,
            {
              width: BL_SIZE,
              height: BL_SIZE,
              left: -BL_SIZE * 0.06,
              bottom: -BL_SIZE * 0.62, // a bit lower so it hugs the corner
              backgroundColor: GREEN_LIGHT,
              borderTopRightRadius: 0,
            },
          ]}
        />

        {/* Center semi-circle */}
        <View
          style={[
            styles.semi,
            {
              width: BC_SIZE,
              height: BC_SIZE,
              bottom: -BC_SIZE * 0.52, // lower to match photo
              left: W / 2 - BC_SIZE / 2,
              backgroundColor: GREEN_DARK,
            },
          ]}
        />

        {/* Bottom-right quarter circle */}
        <View
          style={[
            styles.circle,
            {
              width: BR_SIZE,
              height: BR_SIZE,
              right: -BR_SIZE * 0.06,
              bottom: -BR_SIZE * 0.62,
              backgroundColor: GREEN_LIGHT,
              borderTopLeftRadius: 0,
            },
          ]}
        />
      </View>
    </View>
  );
}

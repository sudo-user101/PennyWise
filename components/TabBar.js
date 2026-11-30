import React from 'react';
import { View, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { useThemeMode } from '../src/state/ThemeContext';

const BRAND_GREEN = '#22C55E';
const INK = '#111827';
const PILL_BG = '#ffffff';
const ACTIVE_FILL = 'rgba(34, 197, 94, 0.2)';
const ACTIVE_FILL_DARK = 'rgba(34, 197, 94, 0.28)';
const RIPPLE_COLOR = 'rgba(34, 197, 94, 0.14)';

const ICONS = {
  Home: (focused, palette) => (
    <Ionicons
      name={focused ? 'home' : 'home-outline'}
      size={22}
      color={focused ? BRAND_GREEN : palette.icon}
    />
  ),
  Search: (focused, palette) => (
    <Ionicons name="search" size={22} color={focused ? BRAND_GREEN : palette.icon} />
  ),
  Wishlist: (focused, palette) => (
    <MaterialIcons
      name={focused ? 'favorite' : 'favorite-border'}
      size={22}
      color={focused ? BRAND_GREEN : palette.icon}
    />
  ),
  Profile: (focused, palette) => (
    <FontAwesome5
      name="user"
      size={20}
      color={focused ? BRAND_GREEN : palette.icon}
      solid={focused}
    />
  ),
};

export default function TabBar({ state, descriptors, navigation }) {
  const { mode } = useThemeMode();
  const isDark = mode === 'dark';
  const palette = {
    background: isDark ? '#111827' : PILL_BG,
    border: isDark ? '#1F2937' : 'rgba(17, 24, 39, 0.05)',
    icon: isDark ? '#E5E7EB' : INK,
    label: isDark ? '#E5E7EB' : INK,
    ripple: isDark ? 'rgba(34, 197, 94, 0.22)' : RIPPLE_COLOR,
    wrapperBg: isDark ? '#0B1018' : 'transparent',
  };

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.wrapper, { backgroundColor: palette.wrapperBg }]}
      testID="custom-tabbar"
    >
      <View style={[styles.container, { backgroundColor: palette.background, borderColor: palette.border }]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const tint = focused ? BRAND_GREEN : palette.label;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
          };

          return (
            <View key={route.key} style={styles.itemSlot}>
              <View style={styles.touchClip}>
                <Pressable
                  onPress={onPress}
                  style={styles.item}
                  android_ripple={{ color: palette.ripple, radius: 28, borderless: false }}
                  accessibilityRole="button"
                  accessibilityState={focused ? { selected: true } : {}}
                  accessibilityLabel={descriptors[route.key]?.options?.tabBarAccessibilityLabel || route.name}
                  testID={`tab-${route.name.toLowerCase()}`}
                >
                  <View
                    style={[
                      styles.iconWrap,
                      focused && (isDark ? styles.iconWrapActiveDark : styles.iconWrapActiveLight),
                    ]}
                  >
                    {ICONS[route.name]?.(focused, palette)}
                  </View>
                  <Text style={[styles.label, { color: tint }]}>{route.name}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const SIZE = 44;

const styles = StyleSheet.create({
  wrapper: { paddingBottom: 6 },
  container: {
    marginHorizontal: 16,
    borderRadius: 28,
    paddingVertical: 9,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  itemSlot: { flex: 1, alignItems: 'center' },
  touchClip: {
    borderRadius: 28,
    overflow: 'hidden',
  },
  item: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  iconWrap: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  iconWrapActiveLight: {
    backgroundColor: ACTIVE_FILL,
    borderWidth: 2,
    borderColor: BRAND_GREEN,
  },
  iconWrapActiveDark: {
    backgroundColor: ACTIVE_FILL_DARK,
    borderWidth: 2,
    borderColor: BRAND_GREEN,
  },
  label: { fontSize: 11, fontWeight: '500' },
});

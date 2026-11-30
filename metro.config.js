// Metro configuration for Expo + Firebase
// Ensures CommonJS (.cjs) files resolve correctly, which some Firebase
// packages use in React Native environments.

const { getDefaultConfig } = require('@expo/metro-config');

/** @type {import('metro-config').ConfigT} */
const config = getDefaultConfig(__dirname);

// Make sure .cjs is included in source extensions for Firebase compatibility
if (!config.resolver.sourceExts.includes('cjs')) {
  config.resolver.sourceExts.push('cjs');
}

// Workaround for Firebase package-exports + Hermes issue on Expo SDK 53
// Prevent Metro from using package exports resolution that breaks firebase/auth
config.resolver.unstable_enablePackageExports = false;

module.exports = config;

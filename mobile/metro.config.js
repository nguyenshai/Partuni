const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Instrumented code must not share a transform cache with normal runs.
if (process.env.COVERAGE === "1") {
  const { FileStore } = require("metro-cache");
  const root = require("path").join(require("os").tmpdir(), "metro-cache-coverage");
  config.cacheStores = [new FileStore({ root })];
  config.cacheVersion = "coverage";
}

module.exports = withNativeWind(config, { input: "./global.css" });

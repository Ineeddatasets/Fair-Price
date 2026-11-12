// Lets the app import the pricing and search logic shared with the web backend (../src/lib).
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, "../src/lib")];
// Always resolve packages from this app, never from the web project one level up.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
config.resolver.extraNodeModules = { "@shared": path.resolve(__dirname, "../src/lib") };

module.exports = config;

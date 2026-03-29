const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const exclusionList =
  require("metro-config/private/defaults/exclusionList").default;

function escapeRegExp(value) {
  return value.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}

const config = getDefaultConfig(__dirname);
const nestedStarterApp = path.resolve(__dirname, "FinancialApp").replace(/\\/g, "/");
const nestedStarterPattern = new RegExp(`^${escapeRegExp(nestedStarterApp)}/.*`);

config.resolver.blockList = exclusionList([nestedStarterPattern]);

module.exports = config;

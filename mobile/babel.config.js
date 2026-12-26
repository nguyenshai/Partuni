module.exports = function (api) {
  const coverage = process.env.COVERAGE === "1";
  api.cache.using(() => coverage);
  return {
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }], "nativewind/babel"],
    plugins: coverage ? [["babel-plugin-istanbul", require("./coverage.config")]] : [],
  };
};

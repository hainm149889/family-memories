module.exports = {
  presets: ["babel-preset-expo"],
  plugins: [
    [
      "module-resolver",
      {
        alias: {
          "@assets": "./src/assets",
          "@utils": "./src/utils",
          "@app": "./src/app",
          "@features": "./src/features",
          "@components": "./src/components",
          "@navigation": "./src/navigation",
          "@theme": "./src/theme",
          "@services": "./src/services",
          "@core": "./src/core",
          "@hooks": "./src/hooks",
          "@shared": "./src/shared",
        },
        root: ["./"],
      },
    ],
  ],
};

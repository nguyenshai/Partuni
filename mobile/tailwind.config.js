/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // Light theme only. "class" (not the default "media") stops NativeWind's web runtime from throwing
  // "Cannot manually set color scheme, as dark mode is type 'media'". Nothing adds the "dark" class,
  // so the web build always stays light; app.json userInterfaceStyle "light" does the same on Android.
  darkMode: "class",
  theme: {
    extend: {
      // Design tokens from Figma "02 — Foundations" (Material Design 3, light, Roboto).
      // Keep in step with src/shared/theme.ts, which holds the same hex values for non-className props.
      colors: {
        primary: { DEFAULT: "#2458A5", container: "#DDE8FF" },
        background: "#FAF9FF",
        surface: "#FFFFFF",
        panel: "#F1F4FA",
        ink: "#181D28",
        muted: "#596579",
        outline: "#D4DBE8",
        success: { DEFAULT: "#126B4B", container: "#DDF1E8" }, // container is derived, not in Figma
        error: { DEFAULT: "#B42334", container: "#FBE3E6" }, // container is derived, not in Figma
      },
      fontSize: {
        // Figma type scale: Page title 27 bold, Section 18 semibold, Card title 16 semibold, Body 14, Chip 12 medium.
        title: ["27px", { lineHeight: "34px", fontWeight: "700" }],
        section: ["18px", { lineHeight: "24px", fontWeight: "600" }],
        card: ["16px", { lineHeight: "22px", fontWeight: "600" }],
        body: ["14px", { lineHeight: "20px" }],
        chip: ["12px", { lineHeight: "16px", fontWeight: "500" }],
      },
      borderRadius: { card: "16px", pill: "999px" },
      spacing: { screen: "24px" }, // Figma screen padding
      minHeight: { field: "56px", button: "50px", touch: "48px" },
    },
  },
  plugins: [],
};

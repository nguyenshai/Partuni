/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // Light theme only. "class" (not the default "media") stops NativeWind's web runtime from throwing
  // "Cannot manually set color scheme, as dark mode is type 'media'". Nothing adds the "dark" class,
  // so the web build always stays light; app.json userInterfaceStyle "light" does the same on Android.
  darkMode: "class",
  theme: {
    extend: {},
  },
  plugins: [],
};

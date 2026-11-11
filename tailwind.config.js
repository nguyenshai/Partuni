/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#2358A6",
        "primary-soft": "#DCE6FB",
        surface: "#F8F9FE",
        ink: "#1B2133",
        muted: "#6B7280",
        danger: "#B42318",
        success: "#1F7A4D",
      },
    },
  },
  plugins: [],
};

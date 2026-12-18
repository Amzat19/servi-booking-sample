/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{vue,ts}"],
  theme: {
    extend: {
      fontFamily: {
        syne: ["Syne", "sans-serif"],
        hanken: ["'Hanken Grotesk'", "sans-serif"],
      },
      colors: {
        // The design tokens the booking screens use (from the product's Figma).
        noun: {
          bg: "#FAF9F6",
          surface: "#F5F4F0",
          card: "#FFFFFF",
          subtle: "#EFEEEB",
          border: "#E2E1DC",
          line: "#E5E4DE",
          divider: "#E9E8E5",
          ink: "#121316",
          "ink-soft": "#1A1C1A",
          body: "#52575F",
          muted: "#9499A1",
          amber: "#D97706",
          "amber-deep": "#B45309",
          emerald: "#10B981",
          "emerald-deep": "#065F46",
          accent: "#B22200",
          "accent-soft": "#FFDAD2",
          teal: "#003A3A",
          gold: "#FFB500",
          orange: "#F36300",
        },
      },
      backgroundImage: {
        "noun-cta": "linear-gradient(to top right, #F36300 -9.3%, #FFB500 78.2%)",
      },
      borderRadius: { DEFAULT: "5px" },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        gold: {
          50: "#fdf8e8",
          100: "#faefc5",
          200: "#f5df8e",
          300: "#eecb4d",
          400: "#e6b522",
          500: "#D4AF37", // JFin primary gold
          600: "#b8922a",
          700: "#936e22",
          800: "#795822",
          900: "#664923",
        },
        jfin: {
          bg: "#000000",
          card: "#1a1a1a",
          cardHover: "#222222",
          border: "#2a2a2a",
          text: "#ffffff",
          textSecondary: "#a0a0a0",
          success: "#34c759",
          danger: "#ff3b30",
        },
      },
    },
  },
  plugins: [],
};

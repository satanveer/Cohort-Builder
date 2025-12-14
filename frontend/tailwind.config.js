/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
      },
      colors: {
        ink: {
          900: "#0b1021",
          700: "#1e2a4a",
          500: "#3b4c79",
          300: "#8da2c2",
        },
        accent: {
          500: "#4ade80",
          400: "#6ee7b7",
        },
      },
    },
  },
  plugins: [],
};

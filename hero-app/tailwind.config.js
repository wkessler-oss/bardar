/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Instrument Sans"', "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
      },
      colors: {
        ink: "#0B2417",
        accent: {
          DEFAULT: "#3054ff",
          dark: "#2040e0",
        },
        brand: "#1FCA52",
      },
    },
  },
  plugins: [],
};

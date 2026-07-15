/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paip: {
          950: "#062A47",
          900: "#08406F",
          800: "#0B5FA5",
          700: "#1272BE",
          600: "#2F8FD4",
          500: "#4FB6D6",
          100: "#E7F3FA",
          50: "#F5FAFD",
        },
        ink: {
          900: "#1B2733",
          700: "#3C4B5A",
          500: "#647285",
          300: "#A8B6C3",
        },
        status: {
          high: "#C0473E",
          mid: "#C98A2B",
          low: "#2E8F63",
        },
      },
      fontFamily: {
        display: ["'Plus Jakarta Sans'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,95,165,0.06), 0 4px 16px rgba(11,95,165,0.06)",
      },
    },
  },
  plugins: [],
};

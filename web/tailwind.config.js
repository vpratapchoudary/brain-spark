/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "sans-serif"],
      },
      screens: {
        // A landscape screen at least 640px across. Declared as a screen so it overrides `sm:`.
        wide: { raw: "(orientation: landscape) and (min-width: 640px)" },
      },
      colors: {
        cream: "#FFFDF7",
        card: "#FFFFFF",
        ink: "#1E293B",
        muted: "#64748B",
        sun: "#FF8A00",
        sunDeep: "#E06D00",
        skyblock: "#0EA5E9",
        skyDeep: "#0284C7",
        emeraldblock: "#10B981",
        emeraldDeep: "#059669",
        berry: "#EC4899",
        berryDeep: "#DB2777",
        grape: "#8B5CF6",
        grapeDeep: "#7C3AED",
      },
      boxShadow: {
        card: "0 10px 25px -5px rgba(30, 41, 59, 0.06), 0 4px 10px -4px rgba(30, 41, 59, 0.04)",
        float: "0 20px 35px -10px rgba(255, 138, 0, 0.25)",
      },
    },
  },
  plugins: [],
};

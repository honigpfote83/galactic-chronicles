import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep space palette
        void: "#05060f",
        abyss: "#0a0e21",
        navy: "#111634",
        panel: "#161c40",
        // Accents
        gold: {
          DEFAULT: "#e8b923",
          soft: "#f2d479",
          deep: "#b8860b",
        },
        nebula: {
          DEFAULT: "#8a4fff",
          soft: "#b18cff",
          deep: "#5a2ca0",
        },
        cosmic: "#3fd0d4",
      },
      fontFamily: {
        heading: ["var(--font-rajdhani)", "sans-serif"],
        body: ["var(--font-exo)", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 20px rgba(138, 79, 255, 0.35)",
        gold: "0 0 18px rgba(232, 185, 35, 0.30)",
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#FDFCF9",
          100: "#FAF7F0",
          200: "#F3EDE0",
        },
        champagne: {
          100: "#F5ECD7",
          300: "#DFC896",
          500: "#C5A059",
          600: "#A8833E",
          700: "#8B692C",
        },
        charcoal: {
          700: "#3D3A36",
          900: "#1F1D1A",
        },
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

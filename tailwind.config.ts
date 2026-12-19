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
        stone: {
          50: "#FAF8F5",
          100: "#F2EFE9",
          200: "#E4DFD7",
          300: "#D2CBC0",
          400: "#A8A095",
          500: "#787168",
          600: "#5A605B",
          700: "#3E433F",
          800: "#282C29",
          900: "#1A1D1B",
        },
        forest: {
          50: "#EFF4F1",
          100: "#DCE6DF",
          200: "#B8CDC0",
          600: "#2E4F41",
          700: "#233D32",
          800: "#1A2E26",
          900: "#11201A",
        },
        terracotta: {
          50: "#FAF2EE",
          100: "#F2E0D7",
          500: "#B26A46",
          600: "#9A5B3C",
          700: "#7D482E",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

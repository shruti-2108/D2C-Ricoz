import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { paper: "rgb(var(--c-paper) / <alpha-value>)", cream: "rgb(var(--c-cream) / <alpha-value>)", forest: "rgb(var(--c-forest) / <alpha-value>)", sage: "rgb(var(--c-sage) / <alpha-value>)", ink: "rgb(var(--c-ink) / <alpha-value>)", sand: "rgb(var(--c-sand) / <alpha-value>)", milk: "rgb(var(--c-milk) / <alpha-value>)", butter: "rgb(var(--c-butter) / <alpha-value>)", cocoa: "rgb(var(--c-cocoa) / <alpha-value>)" },
    fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"], serif: ["var(--font-serif)", "Georgia", "serif"] },
    borderRadius: { xl2: "1.25rem" },
  } },
  plugins: [],
} satisfies Config;

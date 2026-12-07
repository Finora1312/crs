import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        crs: {
          canvas: "#F5F8F6",
          ink: "#17231D",
          muted: "#53665C",
          green: "#087A55",
          "green-soft": "#E6F5ED",
          border: "#DCE6E0"
        },
        ops: {
          canvas: "#0B1411",
          panel: "#111F1A",
          border: "#294037",
          green: "#34D399"
        }
      },
      boxShadow: {
        soft: "0 16px 48px rgba(20, 45, 33, 0.08)"
      },
      borderRadius: { card: "12px" }
    }
  },
  plugins: []
};

export default config;

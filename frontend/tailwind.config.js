/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#090909",
        charcoal: "#171717",
        panel: "#1c1c1c",
        gold: "#D4AF37",
        goldbright: "#F5C542",
        paper: "#F5F5F5",
        muted: "#A1A1AA",
      },
      fontFamily: {
        display: ["'Bebas Neue'", "'Oswald'", "system-ui", "sans-serif"],
        body: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #D4AF37 0%, #F5C542 50%, #D4AF37 100%)",
        "panel-gradient": "linear-gradient(180deg, #1c1c1c 0%, #171717 100%)",
      },
      boxShadow: {
        gold: "0 0 0 1px rgba(212,175,55,0.35), 0 8px 30px rgba(0,0,0,0.6)",
        "gold-lg": "0 0 0 1px rgba(212,175,55,0.5), 0 20px 60px rgba(0,0,0,0.7)",
      },
    },
  },
  plugins: [],
};

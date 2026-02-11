/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Inter', 'sans-serif'],
        heading: ['Poppins', 'sans-serif'],
      },
      colors: {
        background: "#0B0B0B", // Obsidian Black
        surface: "#1F2933",    // Charcoal / Dark Gray Surface
        surfaceHighlight: "#323F4B", // Lighter Charcoal
        border: "#3E4C59",     // Slate for borders
        foreground: "#FFFFFF", // White text
        primary: {
          DEFAULT: "#D4AF37",  // Gold Bullion
          foreground: "#000000", // Black text on Gold
          hover: "#B5952F",    // Darker Gold
        },
        secondary: {
          DEFAULT: "#1F2933",  // Charcoal
          foreground: "#D4AF37", // Gold text
        },
        muted: {
          DEFAULT: "#1F2933",  // Charcoal
          foreground: "#9AA5B1", // Muted Slate text
        },
        accent: {
          DEFAULT: "#F5E6A8",  // Soft Gold
          foreground: "#0B0B0B",
        },
        success: "#10b981",    // Emerald 500
        warning: "#f59e0b",    // Amber 500
        error: "#ef4444",      // Red 500
        input: "#323F4B",      // Lighter Charcoal for inputs
        ring: "#D4AF37",       // Gold Ring
      },
      borderRadius: {
        lg: "0.75rem", // 12px
        md: "0.5rem",  // 8px
        sm: "0.25rem", // 4px
        xl: "1rem",    // 16px
        "2xl": "1.5rem", // 24px
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
}

// tailwind.config.js

/** @type {import('tailwindcss').Config} */
module.exports = {
  // 👈 Esta es la parte CRÍTICA para que Tailwind sepa qué clases generar
  content: [
    "./index.html",
    "./src/**/*.{svelte,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
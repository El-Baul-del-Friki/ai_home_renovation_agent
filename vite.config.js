import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte(), tailwindcss()],
  build: {
    // 👈 Esta línea es clave para evitar el error de new.target
    target: 'es2020', // Asegura que el código compilado use una versión moderna de JS
  }
})

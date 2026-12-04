import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  // `npm run dev:curl` (port 3000) serves the API; the dev front end forwards /api to it
  server: { proxy: { '/api': 'http://localhost:3000' } },
  build: {
    // the lazy-loaded 3D chunk (three.js) is large by nature
    chunkSizeWarningLimit: 1300,
  },
})

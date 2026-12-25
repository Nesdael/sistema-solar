import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { serviceWorker } from './src/pwa/plugin'

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker(fileURLToPath(new URL('./src/pwa/sw.js', import.meta.url)))],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Licencias de las bibliotecas incluidas en el paquete final.
  build: { chunkSizeWarningLimit: 900, license: { fileName: 'licenses.md' },
    // Las bibliotecas cambian poco: en archivos aparte se descargan en paralelo y quedan en caché.
    rolldownOptions: { output: { codeSplitting: { groups: [
      { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 3 },
      { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|zustand)[\\/]/, priority: 2 },
      { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils|gsap)[\\/]/, priority: 1 },
    ] } } } },
  test: { include: ['src/**/*.test.ts'] },
})

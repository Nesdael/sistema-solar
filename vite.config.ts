import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Licencias de las bibliotecas incluidas en el paquete final.
  build: { chunkSizeWarningLimit: 1200, license: { fileName: 'licenses.md' } },
  test: { include: ['src/**/*.test.ts'] },
})

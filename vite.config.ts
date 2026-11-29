import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the built site works both at a domain root and under a
// sub-path (the preview link and the published link differ in shape).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
})

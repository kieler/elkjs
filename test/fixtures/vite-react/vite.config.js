import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/elk-wasm-preview/',
  plugins: [react()]
})

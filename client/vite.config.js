import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The API only accepts this address (see CLIENT_URL in server/.env.example), so never move to another port
  server: { port: 5173, strictPort: true },
})

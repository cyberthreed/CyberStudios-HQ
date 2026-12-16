import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the built page loads from a file inside the packaged app.
export default defineConfig({ base: './', plugins: [react()], server: { port: 5321, strictPort: true, watch: { ignored: ['**/dist-app/**', '**/dist/**', '**/builds/**'] } } })

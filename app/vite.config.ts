import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

/** Dev preview only: lets the browser preview show a read-only copy of this computer's HQ data,
 *  so new screens can be tried on real items. Changes made in the preview stay in the browser. Never part of a build. */
const devData = (): Plugin => ({
  name: 'hq-dev-data', apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__hq-dev-data', (_req, res) => {
      const file = path.join(process.env.APPDATA || '', 'CyberStudios', 'CyberStudios HQ', 'hq-data.json')
      res.setHeader('Content-Type', 'application/json')
      res.end(fs.existsSync(file) ? fs.readFileSync(file) : 'null')
    })
  },
})

// base './' so the built page loads from a file inside the packaged app.
export default defineConfig({ base: './', plugins: [react(), devData()], server: { port: 5321, strictPort: true, watch: { ignored: ['**/dist-app/**', '**/dist/**', '**/builds/**'] } } })

import react from '@vitejs/plugin-react'
import type { Connect } from 'vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

function localOptimizeApi() {
  return {
    name: 'local-optimize-api',
    configureServer(server: { config: { mode: string; root: string }; middlewares: Connect.Server }) {
      const env = loadEnv(server.config.mode, server.config.root, '')
      if (env.OPENAI_API_KEY) process.env.OPENAI_API_KEY = env.OPENAI_API_KEY

      server.middlewares.use('/api/optimize', async (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(Buffer.from(chunk))
          const { POST } = await import('./api/optimize.js')
          const response = await POST(
            new Request('http://127.0.0.1/api/optimize', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: Buffer.concat(chunks).toString(),
            }),
          )
          res.statusCode = response.status
          res.setHeader('Content-Type', 'application/json')
          res.end(await response.text())
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'The optimization request failed.' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), localOptimizeApi()],
  test: {
    environment: 'node',
  },
})

import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Local development only: serves the Vercel functions in /api from the Vite
 * dev server so `npm run dev` runs the whole site, registration included.
 * In production Vercel runs /api itself and this plugin is not used.
 */
function devApi(): Plugin {
  return {
    name: 'mtchacks-dev-api',
    apply: 'serve',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''))

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const match = url.pathname.match(/^\/api\/([\w-]+)\/?$/)
        if (!match) return next()

        const file = path.join(process.cwd(), 'api', `${match[1]}.ts`)
        if (!fs.existsSync(file)) {
          res.statusCode = 404
          res.end('Not found')
          return
        }

        try {
          const mod = await server.ssrLoadModule(file)
          const headers = new Headers()
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) value.forEach((v) => headers.append(key, v))
            else if (value !== undefined) headers.set(key, value)
          }
          if (!headers.has('x-real-ip') && req.socket.remoteAddress) {
            headers.set('x-real-ip', req.socket.remoteAddress)
          }
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
          const request = new Request(url, {
            method: req.method,
            headers,
            body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
            duplex: 'half',
          } as RequestInit)

          const response: Response = await mod.default.fetch(request)
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          server.ssrFixStacktrace(error as Error)
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devApi()],
})

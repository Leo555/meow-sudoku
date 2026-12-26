/**
 * 开发服务器里挂载 /api/*：把 Vercel Functions 的 handler 适配成 connect 中间件，
 * 本地不需要 `vercel dev`，也不需要 KV 凭据（api/_lib/store.ts 会自动用本地文件 KV）。
 *
 * 通过 ssrLoadModule 加载，所以改 api/ 下的代码会热更新。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

type VercelLikeRes = ServerResponse & {
  status(code: number): VercelLikeRes
  send(body: string): void
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(c as Buffer)
  const text = Buffer.concat(chunks).toString('utf8')
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export function devApi(): Plugin {
  return {
    name: 'meow-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        const name = (req.url || '').split('?')[0].replace(/^\//, '')
        if (!/^[a-z]+$/.test(name)) return next()

        const r = res as VercelLikeRes
        r.status = (code) => { r.statusCode = code; return r }
        r.send = (body) => { r.end(body) }

        try {
          const mod = await server.ssrLoadModule(`/api/${name}.ts`)
          // 还原完整路径，handler 里会用 req.url 解析 query
          req.url = req.originalUrl || req.url
          if (req.method === 'POST') (req as IncomingMessage & { body?: unknown }).body = await readJsonBody(req)
          await mod.default(req, r)
        } catch (e) {
          const err = e as { code?: string }
          if (err?.code === 'ERR_LOAD_URL' || err?.code === 'ENOENT') return next() // 没有这个接口
          server.config.logger.error(`[api/${name}] ${(e as Error).stack || e}`)
          if (!r.headersSent) {
            r.statusCode = 500
            r.setHeader('Content-Type', 'application/json; charset=utf-8')
            r.end(JSON.stringify({ error: 'internal_error' }))
          }
        }
      })
    },
  }
}

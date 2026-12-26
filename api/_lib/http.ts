/**
 * Vercel Functions 通用工具：JSON 响应、同源校验、取 IP、取 query 参数。
 * 没有 cookie / token：持有 8 位 code = 拥有读写权限。
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'

export function json(res: VercelResponse, status: number, body: Record<string, unknown>): void {
  res.status(status)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  res.send(JSON.stringify(body))
}

const lower = (s: string) => s.trim().replace(/\/+$/, '').toLowerCase()

const hostOf = (v: string): string | null => {
  try {
    return new URL(v).host.toLowerCase()
  } catch {
    return null
  }
}

/**
 * 同源校验：请求的 Origin（缺失时用 Referer）必须与站点自身的 Host 一致，
 * 或在 ALLOWED_ORIGIN（逗号分隔）白名单里。两者都缺失视为非浏览器请求，直接拒绝。
 *
 * 能挡住：第三方网页用浏览器偷调接口。
 * 挡不住：curl / 脚本（可以伪造任意头）——这类滥用靠编号不可猜 + 限流 + 反作弊兜底。
 *
 * 与参考项目的区别：不写死域名，默认「同源即放行」，本地开发、预览环境、正式域名都无需配置。
 */
export function checkOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin
  const referer = req.headers.referer
  const source = typeof origin === 'string' && origin ? origin : typeof referer === 'string' ? referer : ''
  if (!source) return false

  const allow = (process.env.ALLOWED_ORIGIN || '').split(',').map(lower).filter(Boolean)
  let sourceOrigin: string
  try {
    sourceOrigin = lower(new URL(source).origin)
  } catch {
    return false
  }
  if (allow.includes(sourceOrigin)) return true

  const sourceHost = hostOf(source)
  const fwd = req.headers['x-forwarded-host']
  const selfHosts = [req.headers.host, typeof fwd === 'string' ? fwd.split(',')[0] : undefined]
    .filter((h): h is string => typeof h === 'string' && !!h)
    .map((h) => h.trim().toLowerCase())
  return !!sourceHost && selfHosts.includes(sourceHost)
}

export function getClientIp(req: VercelRequest): string {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  return xff || req.socket?.remoteAddress || 'unknown'
}

/** 用 WHATWG URL 取 query 参数（不依赖 req.query） */
export function getQueryParam(req: VercelRequest, name: string): string | null {
  try {
    return new URL(req.url || '/', 'http://localhost').searchParams.get(name)
  } catch {
    return null
  }
}

/** 解析 POST body（Vercel 已按 content-type 解析时是对象，否则可能是字符串） */
export function readBody(req: VercelRequest): Record<string, unknown> | null {
  let raw: unknown = req.body
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    } catch {
      return null
    }
  }
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null
}

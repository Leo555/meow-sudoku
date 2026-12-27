/**
 * GET /api/sync?code=13800000000
 *
 * 用手机号拉取进度 + 昵称（只读）。
 * 手机号没有存档不是错误：返回 200 { progress: null, nick: null }，
 * 前端据此走「云端没有存档，用本地」的流程。
 * 限流：同 IP 5 分钟最多 30 次。
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isValidCode } from '../shared/types.js'
import { checkOrigin, getClientIp, getQueryParam, json } from './_lib/http.js'
import { getNick, getProgress } from './_lib/kv.js'
import { isRateLimited } from './_lib/ratelimit.js'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (!checkOrigin(req)) return json(res, 403, { error: 'forbidden' })

  const code = (getQueryParam(req, 'code') || '').trim()
  if (!isValidCode(code)) return json(res, 400, { error: 'bad_code' })

  if (await isRateLimited(`rl:sync:${getClientIp(req)}`, 5 * 60, 30)) {
    return json(res, 429, { error: 'too_many_requests' })
  }

  const [progress, nick] = await Promise.all([getProgress(code), getNick(code)])
  // 只有昵称没有进度是异常状态，按「无存档」处理
  if (!progress) return json(res, 200, { progress: null, nick: null })
  json(res, 200, { progress, nick: nick ?? null })
}

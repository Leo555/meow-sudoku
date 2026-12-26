/**
 * POST /api/nick   入参 { code, nick }   返回 { nick }
 *
 * 设置 / 更新昵称（可见身份，也是上榜资格）。
 *   - 同 IP+code 每 5 分钟最多 5 次
 *   - 已设过昵称的改名 7 天冷却；首次设置不限
 *   - 首次设置成功后回填榜单：此前已有的进度立刻上榜
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isValidCode, isValidNick } from '../shared/types.js'
import { checkOrigin, getClientIp, json, readBody } from './_lib/http.js'
import { backfillLeaderboards, getNick, setNick, tryAcquireNickChangeSlot } from './_lib/kv.js'
import { isRateLimited } from './_lib/ratelimit.js'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' })
  if (!checkOrigin(req)) return json(res, 403, { error: 'forbidden' })

  const body = readBody(req)
  const code = String(body?.code || '').trim()
  if (!isValidCode(code)) return json(res, 400, { error: 'bad_code' })
  const nick = typeof body?.nick === 'string' ? body.nick : ''
  if (!isValidNick(nick)) return json(res, 400, { error: 'bad_nick' })

  if (await isRateLimited(`rl:nick:${getClientIp(req)}:${code}`, 5 * 60, 5)) {
    return json(res, 429, { error: 'too_many_requests' })
  }

  const existing = await getNick(code)
  // 幂等：与现有昵称一致直接成功，重复点击不会被冷却误伤
  if (existing === nick) return json(res, 200, { nick })

  const isFirstTime = existing === null
  if (!isFirstTime) {
    const slot = await tryAcquireNickChangeSlot(code)
    if (!slot.ok) return json(res, 429, { error: 'nick_too_frequent', retryAfterSec: slot.retryAfterSec })
  }

  await setNick(code, nick)
  if (isFirstTime) {
    try {
      await backfillLeaderboards(code)
    } catch {
      /* 不影响设置昵称；下一次 save 会写榜 */
    }
  }
  json(res, 200, { nick })
}

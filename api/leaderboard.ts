/**
 * GET /api/leaderboard
 *   ?type=overall&limit=50          综合榜
 *   ?type=level&id=12&limit=50      第 12 关速通榜（id 从 1 起）
 *   可选 &me=<手机号>                 标记请求方自己（isMe），并在自己不在前 N 名时返回 me
 *
 * 公开榜单，但有同源校验；同 IP 5 分钟最多 60 次。响应不含任何玩家的 code。
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { TOTAL_LEVELS, isValidCode } from '../shared/types.js'
import { checkOrigin, getClientIp, getQueryParam, json } from './_lib/http.js'
import { getLevelBoard, getOverallBoard } from './_lib/kv.js'
import { isRateLimited } from './_lib/ratelimit.js'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (!checkOrigin(req)) return json(res, 403, { error: 'forbidden' })
  if (await isRateLimited(`rl:lb:${getClientIp(req)}`, 5 * 60, 60)) {
    return json(res, 429, { error: 'too_many_requests' })
  }

  const type = (getQueryParam(req, 'type') || 'overall').toLowerCase()
  const limit = Number(getQueryParam(req, 'limit') || '50')
  // 非法的 me 静默忽略，避免成为枚举 code 的探测接口
  const meRaw = (getQueryParam(req, 'me') || '').trim()
  const viewer = isValidCode(meRaw) ? meRaw : undefined

  if (type === 'overall') return json(res, 200, { ...(await getOverallBoard(limit, viewer)) })

  if (type === 'level') {
    const id = Number(getQueryParam(req, 'id') || '0')
    if (!Number.isInteger(id) || id < 1 || id > TOTAL_LEVELS) return json(res, 400, { error: 'bad_level_id' })
    return json(res, 200, { ...(await getLevelBoard(id, limit, viewer)) })
  }

  json(res, 400, { error: 'bad_type' })
}

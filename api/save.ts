/**
 * POST /api/save   入参 { code, progress }   返回 { progress }（与云端合并后的最终值）
 *
 * 鉴权：无（持有 code = 持有写权限）。
 *
 * 防护（多层联动）：
 *   1. 同源校验
 *   2. 限流 + 多端并发检测（见 _lib/ratelimit）
 *   3. normalizeProgress 钳制星级 / 剔除不合理用时
 *   4. 通关数单次增量上限：防止本地直接改成全通关后强推
 *   5. 与云端单调合并：进度只增不减，旧设备覆盖不掉新进度
 *
 * 和参考项目的区别：写榜用 await 而不是 fire-and-forget。
 * Serverless 响应后函数可能立刻被冻结，后台任务会丢，榜单就会落后于进度。
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { clearedCount, isValidCode, mergeProgress, normalizeProgress, type Progress } from '../shared/types.js'
import { checkOrigin, getClientIp, json, readBody } from './_lib/http.js'
import { getProgress, setProgress, updateLeaderboards } from './_lib/kv.js'
import { acquireWriteLock, checkWriteRate, commitWriteSession } from './_lib/ratelimit.js'

/**
 * 相对云端，一次提交最多多出多少个通关。
 * 新手机号（云端没有存档）不受限，用于把已有的本地进度首次上云；
 * 参考项目用 5，这里放宽到 10，给「离线连玩几关、之后才联网」留余地。
 */
const MAX_CLEARED_DELTA = 10

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' })
  if (!checkOrigin(req)) return json(res, 403, { error: 'forbidden' })

  const body = readBody(req)
  const code = String(body?.code || '').trim()
  if (!isValidCode(code)) return json(res, 400, { error: 'bad_code' })
  const incoming = normalizeProgress(body?.progress)
  if (!incoming) return json(res, 400, { error: 'bad_progress' })

  const ip = getClientIp(req)
  const ua = String(req.headers['user-agent'] || '')
  const rate = await checkWriteRate(code, ip, ua)
  if (!rate.ok) {
    const payload: Record<string, unknown> = { error: rate.error }
    if (rate.retryAfterSec) payload.retryAfterSec = rate.retryAfterSec
    return json(res, rate.error === 'concurrent_play' ? 409 : 429, payload)
  }

  // 读取 → 校验 → 写入 必须在同一把锁里，否则两个并发请求能叠加绕过增量上限
  const lock = await acquireWriteLock(code)
  if (!lock.ok) return json(res, 429, { error: 'too_fast', retryAfterSec: 2 })

  let current: Progress | null = null
  let merged: Progress
  try {
    current = await getProgress(code)
    if (current && clearedCount(incoming) > clearedCount(current) + MAX_CLEARED_DELTA) {
      return json(res, 400, { error: 'unlock_delta_too_large' })
    }
    merged = current ? mergeProgress(current, incoming) : incoming
    await setProgress(code, merged)
  } finally {
    await lock.release()
  }

  void commitWriteSession(code, ip, ua)

  try {
    await updateLeaderboards(code, merged, current)
  } catch {
    // 写榜失败不影响存档；下一次 save 会按「相对 prev 有变化」再补一次
  }

  json(res, 200, { progress: merged })
}

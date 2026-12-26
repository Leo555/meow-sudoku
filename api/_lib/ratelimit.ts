/**
 * 写接口限流 + 多端并发检测（思路来自 Leo555/maze）。
 *
 *   L1 频率上限  同一 code 5 秒内最多 1 次 save           → too_fast
 *   L2 突发上限  同一 code 5 分钟内最多 12 次 save        → too_many_requests
 *   L3 IP 滥用   同一 IP 1 小时内写了 > 6 个不同 code     → ip_abuse
 *   并发检测     30 秒内 IP 和 UA 同时变化的 save         → concurrent_play
 *
 * 一局数独至少几十秒，真人不会触发 L1/L2；L3 阈值比参考项目略宽，
 * 照顾家里、教室这类多台设备共用一个出口 IP 的场景。
 *
 * 所有 KV 调用失败都按「放行」处理（fail-open）：限流是辅助，
 * 不能因为 KV 抖动让玩家存不了档。
 */
import { createHash } from 'node:crypto'
import { kv } from './store.js'

const MIN_INTERVAL_SEC = 5
const BURST_WINDOW_SEC = 5 * 60
const BURST_MAX = 12
const IP_ABUSE_WINDOW_SEC = 60 * 60
const IP_ABUSE_MAX_CODES = 6
const CONCURRENT_THRESHOLD_SEC = 30
const SESS_TTL_SEC = 60
const WRITE_LOCK_TTL_SEC = 5

export type WriteRateError = 'too_fast' | 'too_many_requests' | 'ip_abuse' | 'concurrent_play'

export interface WriteRateResult {
  ok: boolean
  error?: WriteRateError
  retryAfterSec?: number
}

interface SessRecord {
  ip: string
  ua: string
  ts: number
}

/** 只存 UA 摘要，不落原文 */
const uaHash = (ua: string) => createHash('sha1').update(ua || 'unknown').digest('hex').slice(0, 12)

export async function checkWriteRate(code: string, ip: string, ua: string): Promise<WriteRateResult> {
  const now = Date.now()
  const uaH = uaHash(ua)

  // L1 + 并发检测：依赖 sess:{code}
  let sess: SessRecord | null = null
  try {
    sess = await kv.get<SessRecord>(`sess:${code}`)
  } catch {
    sess = null
  }
  if (sess) {
    const elapsed = (now - sess.ts) / 1000
    // 只判 IP 不够（wifi 切 4G 会变），只判 UA 也不够（同设备换浏览器）；两者同时变才像「不同的人」
    if (sess.ip !== ip && sess.ua !== uaH && elapsed < CONCURRENT_THRESHOLD_SEC) {
      return { ok: false, error: 'concurrent_play' }
    }
    if (elapsed < MIN_INTERVAL_SEC) {
      return { ok: false, error: 'too_fast', retryAfterSec: Math.ceil(MIN_INTERVAL_SEC - elapsed) }
    }
  }

  // L2 突发上限
  try {
    const key = `rl:save:burst:${code}`
    const n = await kv.incr(key)
    if (n === 1) void kv.expire(key, BURST_WINDOW_SEC)
    if (n > BURST_MAX) return { ok: false, error: 'too_many_requests' }
  } catch {
    /* fail-open */
  }

  // L3 同 IP 多 code
  try {
    const key = `rl:save:ip:${ip}`
    const res = await kv.pipeline().sadd(key, code).expire(key, IP_ABUSE_WINDOW_SEC).scard(key).exec()
    if (Number(res[2] ?? 0) > IP_ABUSE_MAX_CODES) return { ok: false, error: 'ip_abuse' }
  } catch {
    /* fail-open */
  }

  return { ok: true }
}

/** 写入成功后更新会话锚点；必须在 setProgress 之后，否则连续 save 会被误判 */
export async function commitWriteSession(code: string, ip: string, ua: string): Promise<void> {
  try {
    await kv.set(`sess:${code}`, { ip, ua: uaHash(ua), ts: Date.now() } satisfies SessRecord, { ex: SESS_TTL_SEC })
  } catch {
    /* 不影响主流程 */
  }
}

/**
 * 同一 code 的写互斥锁，防 TOCTOU：
 * 两个并发 save 都读到旧进度、都通过「增量上限」校验，就能绕过单次上限。
 * KV 异常时放行但不持锁。
 */
export async function acquireWriteLock(code: string): Promise<{ ok: boolean; release: () => Promise<void> }> {
  const key = `lock:save:${code}`
  try {
    if (await kv.set(key, '1', { nx: true, ex: WRITE_LOCK_TTL_SEC })) {
      return {
        ok: true,
        release: async () => {
          try {
            await kv.del(key)
          } catch {
            /* TTL 兜底 */
          }
        },
      }
    }
    return { ok: false, release: async () => {} }
  } catch {
    return { ok: true, release: async () => {} }
  }
}

/** 通用固定窗口限流：窗口内第 max+1 次起返回 true */
export async function isRateLimited(key: string, windowSec: number, max: number): Promise<boolean> {
  try {
    const n = await kv.incr(key)
    if (n === 1) void kv.expire(key, windowSec)
    return n > max
  } catch {
    return false
  }
}

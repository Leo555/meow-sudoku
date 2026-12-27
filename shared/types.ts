/**
 * 前后端共用的协议层（参考 Leo555/maze 的极简账号模型）。
 *
 * 账号模型：
 *   - 11 位大陆手机号（下文统称 code）是用户唯一标识，先输入手机号、再设置昵称
 *   - 没有短信验证：知道手机号即可读写该账号进度（见 api/_lib/http.ts 的说明）
 *   - 服务端只存 code → 进度 的映射，没有 user / token / openid
 *   - 昵称可选，但「设置了昵称」才有资格上榜
 *   - 公开接口永远不返回别人的 code（手机号属于隐私，榜单只展示昵称）
 *
 * 注意：本文件会被 Vercel Functions 直接引用，不要 import src/ 下的任何东西，
 * 也不要用 Node / DOM 专有 API。
 */

/** 关卡总数。与 src/game/levels.ts 的 TOTAL 必须一致（scripts/test-api.mjs 会校验） */
export const TOTAL_LEVELS = 100

// =====================================================================
// 账号标识（手机号）
// =====================================================================

/** 大陆手机号：1 开头，第二位 3~9，共 11 位 */
export const CODE_REGEX = /^1[3-9]\d{9}$/

export function isValidCode(s: unknown): s is string {
  return typeof s === 'string' && CODE_REGEX.test(s)
}

/** 138****1234，用于界面展示 */
export const maskPhone = (p: string) => p.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')

// =====================================================================
// 昵称
// =====================================================================

export const NICK_MIN_LENGTH = 1
export const NICK_MAX_LENGTH = 12

/** 1~12 个字符（emoji 算 1 个）；不允许首尾空白和控制字符 */
export function isValidNick(s: unknown): s is string {
  if (typeof s !== 'string' || s !== s.trim()) return false
  const len = [...s].length
  if (len < NICK_MIN_LENGTH || len > NICK_MAX_LENGTH) return false
  return ![...s].some((ch) => {
    const c = ch.codePointAt(0)!
    return c < 0x20 || c === 0x7f
  })
}

// =====================================================================
// 进度
// =====================================================================

/** 单关最短合理用时（秒）。再快的都按脏数据处理：只丢弃用时，不影响星级 */
export const MIN_TIME_SEC = 15
/** 单关最长合理用时（秒）：3 小时 */
export const MAX_TIME_SEC = 3 * 60 * 60

/** 会同步到云端的进度（音效开关等本地设置不上云） */
export interface Progress {
  /** 每关最佳星级 0~3，0 表示未通关 */
  stars: number[]
  /** 每关最佳用时（秒），0 表示没有有效记录 */
  times: number[]
  /** 已解锁到的最大关卡下标（0 起） */
  unlocked: number
}

export const emptyProgress = (): Progress => ({
  stars: Array(TOTAL_LEVELS).fill(0),
  times: Array(TOTAL_LEVELS).fill(0),
  unlocked: 0,
})

const clampInt = (v: unknown, lo: number, hi: number, fallback = lo) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : fallback

/**
 * 把任意来源的数据规范化为 Progress，是后端反作弊的最后一道防线：
 *   - 星级钳制到 0~3；用时必须在 [MIN_TIME_SEC, MAX_TIME_SEC] 内，否则记为 0
 *   - 没通关（星级 0）的关卡不允许有用时
 *   - 长度固定为 TOTAL_LEVELS，多的丢掉、少的补 0
 */
export function normalizeProgress(raw: unknown): Progress | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Partial<Record<keyof Progress, unknown>>
  const p = emptyProgress()
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    const star = Array.isArray(o.stars) ? clampInt(o.stars[i], 0, 3) : 0
    const t = Array.isArray(o.times) ? clampInt(o.times[i], 0, MAX_TIME_SEC) : 0
    p.stars[i] = star
    p.times[i] = star > 0 && t >= MIN_TIME_SEC ? t : 0
  }
  p.unlocked = clampInt(o.unlocked, 0, TOTAL_LEVELS - 1)
  return p
}

/**
 * 单调合并：星级取大、用时取小（0 = 无记录）、解锁取大。
 * 用于服务端写入、客户端启动拉取。进度只会增加不会倒退，
 * 所以旧设备 / 过期客户端永远覆盖不掉新进度，排行榜也不需要处理「退化」。
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const out = emptyProgress()
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    out.stars[i] = Math.max(a.stars[i] ?? 0, b.stars[i] ?? 0)
    const ta = a.times[i] || 0
    const tb = b.times[i] || 0
    out.times[i] = ta && tb ? Math.min(ta, tb) : ta || tb
  }
  out.unlocked = Math.max(a.unlocked, b.unlocked)
  return out
}

export const clearedCount = (p: Progress) => p.stars.reduce((n, s) => n + (s > 0 ? 1 : 0), 0)
export const totalStars = (p: Progress) => p.stars.reduce((n, s) => n + s, 0)

/** 两份进度是否完全一致 */
export const sameProgress = (a: Progress, b: Progress) =>
  a.unlocked === b.unlocked && a.stars.every((s, i) => s === b.stars[i]) && a.times.every((t, i) => t === b.times[i])

// =====================================================================
// 排行榜
// =====================================================================

/**
 * 综合榜分数 = 通关数 * 1000 + 总星数。
 * 通关多的永远在前（星数最多 300 < 1000），同通关数再比星数。
 */
export const overallScore = (p: Progress) => clearedCount(p) * 1000 + totalStars(p)

export function parseOverallScore(score: number): { cleared: number; stars: number } {
  const cleared = Math.floor(score / 1000)
  return { cleared, stars: score - cleared * 1000 }
}

/** 综合榜一行（不含 code；isMe 由后端比对请求方后下发） */
export interface OverallRankItem {
  rank: number
  nick: string
  cleared: number
  stars: number
  isMe: boolean
}

/** 单关速通榜一行 */
export interface LevelRankItem {
  rank: number
  nick: string
  /** 最佳用时（秒） */
  time: number
  stars: number
  isMe: boolean
}

export interface OverallBoard {
  type: 'overall'
  items: OverallRankItem[]
  /** 请求方自己的名次（带有效 ?me= 且已上榜时返回；可能不在 items 里） */
  me: OverallRankItem | null
}

export interface LevelBoard {
  type: 'level'
  /** 关卡序号，1 起 */
  levelId: number
  items: LevelRankItem[]
  me: LevelRankItem | null
}

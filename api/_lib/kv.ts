/**
 * KV 数据访问层（仅后端使用）
 *
 * 键空间（连接真实 KV 时由 _lib/store.ts 统一加 meow-sudoku: 前缀，与其他游戏隔离）：
 *   code:{手机号}   → { progress, updatedAt }  玩家进度（TTL 1 年，读写都续期）
 *   nick:{手机号}   → string                    昵称（TTL 1 年）
 *   nick:cd:{手机号}   → ts                        改名冷却占位（TTL 7 天）
 *   lb:overall      → ZSET  member=code, score=综合分（通关数*1000+总星数）
 *   lb:lvl:{1..100} → ZSET  member=code, score=最佳用时（秒，越小越靠前）
 *
 * 进度写入是「单调合并」的（见 shared/types.ts mergeProgress）：进度只增不减，
 * 所以排行榜只需要 zadd，不用处理「退化 / 清除」。
 */
import {
  type LevelBoard,
  type LevelRankItem,
  type OverallBoard,
  type OverallRankItem,
  type Progress,
  TOTAL_LEVELS,
  overallScore,
  parseOverallScore,
} from '../../shared/types.js'
import { kv } from './store.js'

const TTL_SECONDS = 365 * 24 * 60 * 60
const NICK_COOLDOWN_SEC = 7 * 24 * 60 * 60

interface CodeRecord {
  progress: Progress
  updatedAt: number
}

// ============================================================
// 进度 / 昵称
// ============================================================

export async function getProgress(code: string): Promise<Progress | null> {
  const rec = await kv.get<CodeRecord>(`code:${code}`)
  if (!rec) return null
  void kv.expire(`code:${code}`, TTL_SECONDS)
  return rec.progress
}

export async function setProgress(code: string, progress: Progress): Promise<void> {
  const rec: CodeRecord = { progress, updatedAt: Date.now() }
  await kv.set(`code:${code}`, rec, { ex: TTL_SECONDS })
}

export const getNick = (code: string) => kv.get<string>(`nick:${code}`)

export async function setNick(code: string, nick: string): Promise<void> {
  await kv.set(`nick:${code}`, nick, { ex: TTL_SECONDS })
}

/**
 * 改名冷却：已设过昵称的玩家 7 天只能改一次。
 * 用 SET NX EX 原子占位；KV 异常时放行（fail-open），避免抖动卡死合法玩家。
 */
export async function tryAcquireNickChangeSlot(code: string): Promise<{ ok: boolean; retryAfterSec?: number }> {
  const key = `nick:cd:${code}`
  try {
    if (await kv.set(key, Date.now(), { nx: true, ex: NICK_COOLDOWN_SEC })) return { ok: true }
    const ttl = await kv.ttl(key)
    return { ok: false, retryAfterSec: ttl > 0 ? ttl : NICK_COOLDOWN_SEC }
  } catch {
    return { ok: true }
  }
}

const mgetNick = async (codes: string[]) =>
  codes.length ? await kv.mget<string>(...codes.map((c) => `nick:${c}`)) : []

// ============================================================
// 写榜
// ============================================================

/**
 * 把进度写进排行榜。只写「相对 prev 有变化」的榜：
 *   - 综合分变了才 zadd 综合榜
 *   - 某关最佳用时变了才 zadd 那一关的速通榜
 * prev 为 null（首次 / 回填）时写全部。一次 pipeline 完成。
 */
async function writeBoards(code: string, progress: Progress, prev: Progress | null): Promise<void> {
  const pipe = kv.pipeline()
  let n = 0

  const score = overallScore(progress)
  if (score > 0 && (!prev || overallScore(prev) !== score)) {
    pipe.zadd('lb:overall', { score, member: code })
    n++
  }
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    const t = progress.times[i]
    if (t > 0 && (!prev || prev.times[i] !== t)) {
      pipe.zadd(`lb:lvl:${i + 1}`, { score: t, member: code })
      n++
    }
  }
  if (n) await pipe.exec()
}

/** save 之后调用。上榜资格 = 已设置昵称，没有昵称直接跳过 */
export async function updateLeaderboards(code: string, progress: Progress, prev: Progress | null): Promise<void> {
  if (!(await getNick(code))) return
  await writeBoards(code, progress, prev)
}

/** 首次设置昵称后调用：把此前已存的进度补写进榜单，立刻可见排名 */
export async function backfillLeaderboards(code: string): Promise<void> {
  const progress = await getProgress(code)
  if (progress) await writeBoards(code, progress, null)
}

// ============================================================
// 读榜
// ============================================================

const clampLimit = (n: number) => Math.max(1, Math.min(100, Math.floor(Number.isFinite(n) ? n : 50)))

/** zrange WITHSCORES 返回的 [m1, s1, m2, s2...] 拆成两个数组 */
function splitScores(raw: (string | number)[]) {
  const members: string[] = []
  const scores: number[] = []
  for (let i = 0; i < raw.length; i += 2) {
    members.push(String(raw[i]))
    scores.push(Number(raw[i + 1]))
  }
  return { members, scores }
}

/**
 * 综合榜 top N。
 * 响应里没有任何 code：isMe 由这里比对 viewerCode 后下发；
 * viewerCode 不在 top N 时单独查出名次放进 me。
 */
export async function getOverallBoard(limit: number, viewer?: string): Promise<OverallBoard> {
  const { members, scores } = splitScores(
    await kv.zrange('lb:overall', 0, clampLimit(limit) - 1, { rev: true, withScores: true }),
  )
  const nicks = await mgetNick(members)

  const items: OverallRankItem[] = []
  members.forEach((code, i) => {
    const nick = nicks[i]
    if (!nick) return // 没昵称的不展示
    items.push({ rank: items.length + 1, nick, ...parseOverallScore(scores[i]), isMe: code === viewer })
  })

  let me: OverallRankItem | null = items.find((x) => x.isMe) ?? null
  if (!me && viewer) {
    const [rank, score, nick] = await Promise.all([
      kv.zrevrank('lb:overall', viewer),
      kv.zscore('lb:overall', viewer),
      getNick(viewer),
    ])
    if (rank !== null && score !== null && nick) {
      me = { rank: rank + 1, nick, ...parseOverallScore(score), isMe: true }
    }
  }
  return { type: 'overall', items, me }
}

/** 单关速通榜（用时升序）。星级从各玩家进度里批量取，一次 mget */
export async function getLevelBoard(levelId: number, limit: number, viewer?: string): Promise<LevelBoard> {
  const key = `lb:lvl:${levelId}`
  const { members, scores } = splitScores(await kv.zrange(key, 0, clampLimit(limit) - 1, { withScores: true }))

  const [nicks, recs] = await Promise.all([
    mgetNick(members),
    members.length ? kv.mget<CodeRecord>(...members.map((c) => `code:${c}`)) : Promise.resolve([]),
  ])

  const items: LevelRankItem[] = []
  members.forEach((code, i) => {
    const nick = nicks[i]
    if (!nick) return
    items.push({
      rank: items.length + 1,
      nick,
      time: scores[i],
      stars: recs[i]?.progress.stars[levelId - 1] ?? 0,
      isMe: code === viewer,
    })
  })

  let me: LevelRankItem | null = items.find((x) => x.isMe) ?? null
  if (!me && viewer) {
    const [rank, time, nick, progress] = await Promise.all([
      kv.zrank(key, viewer),
      kv.zscore(key, viewer),
      getNick(viewer),
      getProgress(viewer),
    ])
    if (rank !== null && time !== null && nick) {
      me = { rank: rank + 1, nick, time, stars: progress?.stars[levelId - 1] ?? 0, isMe: true }
    }
  }
  return { type: 'level', levelId, items, me }
}

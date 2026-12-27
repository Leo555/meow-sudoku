/**
 * 云端接口封装。所有函数都不抛异常：失败用返回值表达，调用方按错误码路由文案。
 */
import {
  type LevelBoard,
  type OverallBoard,
  type Progress,
  isValidCode,
  isValidNick,
  normalizeProgress,
} from '../../shared/types'

/** 所有请求统一 8 秒超时，网络挂起时不会一直卡住 UI */
const TIMEOUT_MS = 8000
const req = (path: string, init: RequestInit = {}) =>
  fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS), ...init })

/** 拉取：云端没有该编号 / 网络异常 / 限流 / 参数错 统一返回 null */
export async function pullByCode(code: string): Promise<{ progress: Progress; nick: string | null } | null> {
  if (!isValidCode(code)) return null
  try {
    const res = await req(`/api/sync?code=${encodeURIComponent(code)}`)
    if (res.status !== 200) return null
    const data = await res.json()
    const progress = normalizeProgress(data.progress)
    if (!progress) return null // 200 + progress:null = 云端无存档
    return { progress, nick: typeof data.nick === 'string' && isValidNick(data.nick) ? data.nick : null }
  } catch {
    return null
  }
}

export type PushError =
  | 'too_fast'
  | 'too_many_requests'
  | 'ip_abuse'
  | 'concurrent_play'
  | 'unlock_delta_too_large'
  | 'forbidden'
  | 'bad_code'
  | 'bad_progress'
  | 'network'

export interface PushResult {
  ok: boolean
  error?: PushError
  /** 后端建议的重试间隔（秒） */
  retryAfterSec?: number
  /** 成功时云端合并后的最终进度 */
  progress?: Progress
}

async function failure<E extends string>(res: Response): Promise<{ error: E; retryAfterSec?: number }> {
  try {
    const b = (await res.json()) as { error?: string; retryAfterSec?: number }
    return { error: (b.error ?? 'network') as E, retryAfterSec: typeof b.retryAfterSec === 'number' ? b.retryAfterSec : undefined }
  } catch {
    return { error: 'network' as E }
  }
}

const post = (path: string, body: unknown) =>
  req(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export async function pushProgress(code: string, progress: Progress): Promise<PushResult> {
  if (!isValidCode(code)) return { ok: false, error: 'bad_code' }
  try {
    const res = await post('/api/save', { code, progress })
    if (res.status === 200) {
      const merged = normalizeProgress((await res.json()).progress)
      return merged ? { ok: true, progress: merged } : { ok: false, error: 'network' }
    }
    return { ok: false, ...(await failure<PushError>(res)) }
  } catch {
    return { ok: false, error: 'network' }
  }
}

export type NickError = 'bad_code' | 'bad_nick' | 'too_many_requests' | 'nick_too_frequent' | 'forbidden' | 'network'

export interface NickResult {
  ok: boolean
  error?: NickError
  /** 改名冷却剩余秒数（仅 nick_too_frequent） */
  retryAfterSec?: number
}

export async function pushNick(code: string, nick: string): Promise<NickResult> {
  if (!isValidCode(code)) return { ok: false, error: 'bad_code' }
  if (!isValidNick(nick)) return { ok: false, error: 'bad_nick' }
  try {
    const res = await post('/api/nick', { code, nick })
    if (res.status === 200) return (await res.json()).nick === nick ? { ok: true } : { ok: false, error: 'network' }
    return { ok: false, ...(await failure<NickError>(res)) }
  } catch {
    return { ok: false, error: 'network' }
  }
}

/** 榜单：失败返回 null（和「榜是空的」区分开，UI 才能提示重试） */
export async function fetchOverall(myCode: string | null, limit = 50): Promise<OverallBoard | null> {
  return fetchBoard<OverallBoard>({ type: 'overall', limit: String(limit) }, myCode)
}

/** @param levelId 关卡序号，1 起 */
export async function fetchLevel(levelId: number, myCode: string | null, limit = 50): Promise<LevelBoard | null> {
  return fetchBoard<LevelBoard>({ type: 'level', id: String(levelId), limit: String(limit) }, myCode)
}

async function fetchBoard<T>(params: Record<string, string>, myCode: string | null): Promise<T | null> {
  try {
    const q = new URLSearchParams(params)
    if (isValidCode(myCode)) q.set('me', myCode)
    const res = await req(`/api/leaderboard?${q}`)
    return res.status === 200 ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

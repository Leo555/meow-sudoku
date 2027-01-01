/**
 * KV 客户端入口。
 *
 *   - 配置了 KV_REST_API_URL（Vercel KV / Upstash）→ 用真实 KV，所有 key 自动加命名空间前缀
 *     （默认 meow-sudoku:，可用 MEOW_KV_PREFIX 覆盖），避免与共用同一 Redis 的其他游戏串数据
 *   - 没配置（本地开发、自测）→ 用 localKv：带 TTL，默认持久化到 .data/kv.json（本身就是项目独立文件）
 *       MEOW_KV_FILE=memory  只放内存（自测用）
 *       MEOW_KV_FILE=<path>  自定义文件
 *
 * 业务代码只依赖下面的 Kv 接口，不直接 import @vercel/kv。
 */
import { kv as vercelKv } from '@vercel/kv'
import { createLocalKv } from './localKv.js'

export interface KvPipeline {
  zadd(key: string, entry: { score: number; member: string }): KvPipeline
  sadd(key: string, ...members: string[]): KvPipeline
  expire(key: string, sec: number): KvPipeline
  scard(key: string): KvPipeline
  exec(): Promise<unknown[]>
}

export interface Kv {
  get<T = unknown>(key: string): Promise<T | null>
  set(key: string, value: unknown, opts?: { ex?: number; nx?: boolean }): Promise<'OK' | null>
  del(...keys: string[]): Promise<number>
  incr(key: string): Promise<number>
  expire(key: string, sec: number): Promise<number>
  ttl(key: string): Promise<number>
  mget<T = unknown>(...keys: string[]): Promise<(T | null)[]>
  zadd(key: string, entry: { score: number; member: string }): Promise<number>
  zrem(key: string, ...members: string[]): Promise<number>
  zrange(key: string, start: number, stop: number, opts?: { rev?: boolean; withScores?: boolean }): Promise<(string | number)[]>
  zrank(key: string, member: string): Promise<number | null>
  zrevrank(key: string, member: string): Promise<number | null>
  zscore(key: string, member: string): Promise<number | null>
  sadd(key: string, ...members: string[]): Promise<number>
  scard(key: string): Promise<number>
  pipeline(): KvPipeline
}

const rawPrefix = (process.env.MEOW_KV_PREFIX ?? 'meow-sudoku:').trim()
const PREFIX = rawPrefix && !rawPrefix.endsWith(':') ? `${rawPrefix}:` : rawPrefix

/** 给所有 KV 命令（含 pipeline）的 key 加游戏前缀，隔离共用 Redis 的其他项目 */
export function withNamespace(base: Kv, prefix: string = PREFIX): Kv {
  const k = (key: string) => prefix + key
  return {
    get: (key) => base.get(k(key)),
    set: (key, value, opts) => base.set(k(key), value, opts),
    del: (...keys) => base.del(...keys.map(k)),
    incr: (key) => base.incr(k(key)),
    expire: (key, sec) => base.expire(k(key), sec),
    ttl: (key) => base.ttl(k(key)),
    mget: (...keys) => base.mget(...keys.map(k)),
    zadd: (key, entry) => base.zadd(k(key), entry),
    zrem: (key, ...members) => base.zrem(k(key), ...members),
    zrange: (key, start, stop, opts) => base.zrange(k(key), start, stop, opts),
    zrank: (key, member) => base.zrank(k(key), member),
    zrevrank: (key, member) => base.zrevrank(k(key), member),
    zscore: (key, member) => base.zscore(k(key), member),
    sadd: (key, ...members) => base.sadd(k(key), ...members),
    scard: (key) => base.scard(k(key)),
    pipeline() {
      const inner = base.pipeline()
      const p: KvPipeline = {
        zadd: (key, entry) => (inner.zadd(k(key), entry), p),
        sadd: (key, ...members) => (inner.sadd(k(key), ...members), p),
        expire: (key, sec) => (inner.expire(k(key), sec), p),
        scard: (key) => (inner.scard(k(key)), p),
        exec: () => inner.exec(),
      }
      return p
    },
  }
}

const g = globalThis as { __meowLocalKv?: Kv }

function pick(): Kv {
  if (process.env.KV_REST_API_URL) return withNamespace(vercelKv as unknown as Kv)
  // 挂在 globalThis 上：dev server 热更新重新加载本模块时不丢状态
  const f = process.env.MEOW_KV_FILE
  g.__meowLocalKv ??= createLocalKv(f === 'memory' ? null : (f ?? '.data/kv.json'))
  return g.__meowLocalKv
}

export const kv: Kv = pick()

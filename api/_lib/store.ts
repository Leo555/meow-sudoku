/**
 * KV 客户端入口。
 *
 *   - 配置了 KV_REST_API_URL（Vercel KV / Upstash）→ 用真实 KV
 *   - 没配置（本地开发、自测）→ 用 localKv：带 TTL，默认持久化到 .data/kv.json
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

const g = globalThis as { __meowLocalKv?: Kv }

function pick(): Kv {
  if (process.env.KV_REST_API_URL) return vercelKv as unknown as Kv
  // 挂在 globalThis 上：dev server 热更新重新加载本模块时不丢状态
  const f = process.env.MEOW_KV_FILE
  g.__meowLocalKv ??= createLocalKv(f === 'memory' ? null : (f ?? '.data/kv.json'))
  return g.__meowLocalKv
}

export const kv: Kv = pick()

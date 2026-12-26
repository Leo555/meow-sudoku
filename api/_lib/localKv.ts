/**
 * 本地开发 / 自测用的 KV 实现：只覆盖项目用到的命令，语义与 Redis 对齐（含 TTL）。
 * 状态可持久化到 JSON 文件，dev server 重启后排行榜不会丢。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { Kv, KvPipeline } from './store.js'

interface Dump {
  strings: Record<string, { v: unknown; exp: number | null }>
  zsets: Record<string, Record<string, number>>
  sets: Record<string, string[]>
}

export function createLocalKv(file: string | null): Kv {
  const strings = new Map<string, { v: unknown; exp: number | null }>()
  const zsets = new Map<string, Map<string, number>>()
  const sets = new Map<string, Set<string>>()

  if (file && existsSync(file)) {
    try {
      const d = JSON.parse(readFileSync(file, 'utf8')) as Dump
      for (const [k, v] of Object.entries(d.strings ?? {})) strings.set(k, v)
      for (const [k, v] of Object.entries(d.zsets ?? {})) zsets.set(k, new Map(Object.entries(v)))
      for (const [k, v] of Object.entries(d.sets ?? {})) sets.set(k, new Set(v))
    } catch {
      /* 文件损坏就当空库 */
    }
  }

  let timer: ReturnType<typeof setTimeout> | null = null
  const persist = () => {
    if (!file || timer) return
    timer = setTimeout(() => {
      timer = null
      const d: Dump = {
        strings: Object.fromEntries(strings),
        zsets: Object.fromEntries([...zsets].map(([k, z]) => [k, Object.fromEntries(z)])),
        sets: Object.fromEntries([...sets].map(([k, s]) => [k, [...s]])),
      }
      try {
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, JSON.stringify(d))
      } catch {
        /* 写盘失败不影响开发 */
      }
    }, 200)
  }

  const alive = (k: string) => {
    const e = strings.get(k)
    if (e && e.exp !== null && e.exp <= Date.now()) {
      strings.delete(k)
      return undefined
    }
    return e
  }
  const sortedZ = (key: string, rev: boolean) => {
    const z = zsets.get(key)
    if (!z) return []
    // 同分按 member 字典序，与 Redis 一致
    return [...z].sort((a, b) => (rev ? b[1] - a[1] || (a[0] < b[0] ? 1 : -1) : a[1] - b[1] || (a[0] < b[0] ? -1 : 1)))
  }

  const kv: Kv = {
    async get<T>(key: string) {
      return (alive(key)?.v as T | undefined) ?? null
    },
    async set(key, value, opts) {
      if (opts?.nx && alive(key)) return null
      strings.set(key, { v: value, exp: opts?.ex ? Date.now() + opts.ex * 1000 : null })
      persist()
      return 'OK'
    },
    async del(...keys) {
      let n = 0
      for (const k of keys) if (strings.delete(k)) n++
      persist()
      return n
    },
    async incr(key) {
      const e = alive(key)
      const v = (typeof e?.v === 'number' ? e.v : 0) + 1
      strings.set(key, { v, exp: e?.exp ?? null })
      persist()
      return v
    },
    async expire(key, sec) {
      const e = alive(key)
      if (e) e.exp = Date.now() + sec * 1000
      else if (!zsets.has(key) && !sets.has(key)) return 0
      persist()
      return 1
    },
    async ttl(key) {
      const e = alive(key)
      if (!e) return -2
      return e.exp === null ? -1 : Math.max(1, Math.ceil((e.exp - Date.now()) / 1000))
    },
    async mget<T>(...keys: string[]) {
      return keys.map((k) => (alive(k)?.v as T | undefined) ?? null)
    },
    async zadd(key, entry) {
      const z = zsets.get(key) ?? new Map<string, number>()
      const isNew = !z.has(entry.member)
      z.set(entry.member, entry.score)
      zsets.set(key, z)
      persist()
      return isNew ? 1 : 0
    },
    async zrem(key, ...members) {
      const z = zsets.get(key)
      let n = 0
      for (const m of members) if (z?.delete(m)) n++
      persist()
      return n
    },
    async zrange(key, start, stop, opts = {}) {
      const rows = sortedZ(key, !!opts.rev).slice(start, stop + 1)
      return opts.withScores ? rows.flatMap(([m, s]) => [m, s]) : rows.map(([m]) => m)
    },
    async zrank(key, member) {
      const i = sortedZ(key, false).findIndex(([m]) => m === member)
      return i < 0 ? null : i
    },
    async zrevrank(key, member) {
      const i = sortedZ(key, true).findIndex(([m]) => m === member)
      return i < 0 ? null : i
    },
    async zscore(key, member) {
      return zsets.get(key)?.get(member) ?? null
    },
    async sadd(key, ...members) {
      const s = sets.get(key) ?? new Set<string>()
      let n = 0
      for (const m of members) if (!s.has(m)) { s.add(m); n++ }
      sets.set(key, s)
      persist()
      return n
    },
    async scard(key) {
      return sets.get(key)?.size ?? 0
    },
    pipeline() {
      const ops: (() => Promise<unknown>)[] = []
      const p: KvPipeline = {
        zadd: (k, e) => (ops.push(() => kv.zadd(k, e)), p),
        sadd: (k, ...m) => (ops.push(() => kv.sadd(k, ...m)), p),
        expire: (k, s) => (ops.push(() => kv.expire(k, s)), p),
        scard: (k) => (ops.push(() => kv.scard(k)), p),
        exec: async () => {
          const out: unknown[] = []
          for (const op of ops) out.push(await op())
          return out
        },
      }
      return p
    },
  }
  return kv
}

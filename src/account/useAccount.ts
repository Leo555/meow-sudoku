import { useCallback, useEffect, useRef, useState } from 'react'
import { emptyProgress, isValidCode, mergeProgress, type Progress } from '../../shared/types'
import { toProgress, type SaveData } from '../game/save'
import { pullByCode, pushNick, pushProgress, type NickResult } from './cloud'
import { loadCode, loadNick, saveCode, saveNick } from './identity'
import { pushErrorMessage } from './messages'

interface Options {
  save: SaveData
  /** 云端进度并进本地（并集） */
  mergeRemote(p: Progress): void
  /** 整体换成另一个账号的进度 */
  replaceProgress(p: Progress): void
  /** 同步出问题时给玩家的提示 */
  notify(msg: string): void
}

/** ok=false 表示手机号格式不对；nick 为该账号已有的昵称（新号码为 null） */
export interface LoginResult { ok: boolean; nick: string | null }

const keyOf = (p: Progress) => JSON.stringify([p.stars, p.times, p.unlocked])
/** 瞬时错误最多自动重试几次；之后等下一次进度变化再推 */
const MAX_RETRIES = 3

/**
 * 账号 + 云同步：手机号就是身份（code），流程是「先输入手机号 → 再设置昵称」。
 *
 *   未登录    没有手机号：只存本地，不同步、不上榜
 *   登录      输入手机号：首次登录把本地进度并进云端账号；换号则整体替换为该号的进度
 *   进度变化  与「上次已同步的云端状态」不一致就推送；瞬时错误按后端建议间隔自动重试
 *   设昵称    成功后服务端会把已有进度补写进榜单
 */
export function useAccount({ save, mergeRemote, replaceProgress, notify }: Options) {
  const [code, setCode] = useState<string | null>(loadCode)
  const [nick, setNickState] = useState<string | null>(loadNick)
  /** 启动拉取是否已完成（完成前不推送、不弹账号门槛） */
  const [ready, setReady] = useState(false)
  const [tick, setTick] = useState(0)

  const key = keyOf(save)
  /** 云端当前已知状态的指纹。空进度作初值：全新玩家不会白白创建一条云端记录 */
  const synced = useRef(keyOf(emptyProgress()))
  const inflight = useRef(false)
  const attempts = useRef(0)
  const lastKey = useRef('')
  const lastToastAt = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // 副作用里总是读最新的 save / 回调，而不必把它们放进依赖数组（那样每次渲染都会重跑）
  const latest = useRef({ save, mergeRemote, notify })
  useEffect(() => { latest.current = { save, mergeRemote, notify } })
  const bootCode = useRef(code)

  // 启动拉取。StrictMode 下会跑两次，用 off 丢弃第一次的结果
  useEffect(() => {
    const c = bootCode.current
    if (!c) { setReady(true); return }
    let off = false
    void pullByCode(c).then((remote) => {
      if (off) return
      if (remote) {
        synced.current = keyOf(remote.progress)
        latest.current.mergeRemote(remote.progress)
        setNickState(remote.nick)
        saveNick(remote.nick)
      }
      setReady(true)
    })
    return () => { off = true }
    // 只在挂载时拉一次；换号走 login
  }, [])

  // 进度推送
  useEffect(() => {
    if (!code || !ready || inflight.current || key === synced.current) return
    if (key !== lastKey.current) { lastKey.current = key; attempts.current = 0 }

    inflight.current = true
    const sent = toProgress(latest.current.save)
    void pushProgress(code, sent).then((r) => {
      inflight.current = false
      if (r.ok && r.progress) {
        // 服务端是并集写入，可能比本地多；合并回来。
        // 指纹取 sent ∪ server，这样即使服务端对数据做了裁剪也不会陷入反复推送
        synced.current = keyOf(mergeProgress(sent, r.progress))
        latest.current.mergeRemote(r.progress)
        setTick((t) => t + 1) // 推送期间若本地又有新进度，补推一次
        return
      }
      const transient = r.error === 'too_fast' || r.error === 'network'
      if (transient && attempts.current < MAX_RETRIES) {
        attempts.current++
        const wait = Math.max(1, r.retryAfterSec ?? (r.error === 'network' ? 5 : 3))
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setTick((t) => t + 1), wait * 1000)
        return
      }
      const msg = r.error ? pushErrorMessage(r.error) : null
      if (msg && Date.now() - lastToastAt.current > 10_000) {
        lastToastAt.current = Date.now()
        latest.current.notify(msg)
      }
    })
  }, [ready, key, code, tick])

  useEffect(() => () => clearTimeout(timer.current), [])

  const setNick = useCallback(
    async (n: string): Promise<NickResult> => {
      if (!code) return { ok: false, error: 'bad_code' }
      const r = await pushNick(code, n)
      if (r.ok) { setNickState(n); saveNick(n) }
      return r
    },
    [code],
  )

  /** 输入手机号登录（新号码也算成功：云端没有记录就当新账号，之后首次同步时创建） */
  const login = useCallback(
    async (phone: string): Promise<LoginResult> => {
      if (!isValidCode(phone)) return { ok: false, nick: null }
      const remote = await pullByCode(phone)
      const first = code === null
      saveCode(phone)
      setCode(phone)
      inflight.current = false
      attempts.current = 0
      if (remote) {
        synced.current = keyOf(remote.progress)
        if (first) mergeRemote(remote.progress) // 首次登录：保留本机已有进度
        else replaceProgress(remote.progress)
      } else {
        synced.current = keyOf(emptyProgress())
        if (!first) replaceProgress(emptyProgress()) // 换到一个全新的号：从头开始
      }
      const n = remote?.nick ?? null
      setNickState(n)
      saveNick(n)
      return { ok: true, nick: n }
    },
    [code, mergeRemote, replaceProgress],
  )

  return { code, nick, ready, setNick, login }
}

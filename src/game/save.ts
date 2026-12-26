import { useCallback, useEffect, useState } from 'react'
import {
  MAX_TIME_SEC,
  MIN_TIME_SEC,
  mergeProgress,
  normalizeProgress,
  totalStars,
  type Progress,
} from '../../shared/types'
import { audioOn } from '../audio/sfx'
import { PER, TOTAL } from './levels'
import { WORLDS } from './worlds'

/** 本地存档 = 会同步到云端的进度 + 仅本机的设置 */
export interface SaveData extends Progress {
  sound: boolean
}

const KEY = 'meow-sudoku-v1'

/** 旧版（每世界 6 关，共 30 关）存档的关卡数 */
const LEGACY_PER = 6
const LEGACY_TOTAL = WORLDS.length * LEGACY_PER
/** 旧关卡下标 → 新关卡下标：保持「同一世界、同一序号」 */
const fromLegacy = (l: number) => Math.floor(l / LEGACY_PER) * PER + (l % LEGACY_PER)

const clampLevel = (n: number) => Math.min(Math.max(n, 0), TOTAL - 1)

function parseStars(raw: unknown): number[] {
  const stars: number[] = Array(TOTAL).fill(0)
  if (!Array.isArray(raw)) return stars
  if (raw.length === TOTAL) {
    raw.forEach((v, i) => { stars[i] = Number.isInteger(v) ? Math.min(Math.max(v, 0), 3) : 0 })
  } else if (raw.length === LEGACY_TOTAL) {
    raw.forEach((v, l) => { stars[fromLegacy(l)] = Number.isInteger(v) ? Math.min(Math.max(v, 0), 3) : 0 })
  }
  return stars
}

function load(): SaveData {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}')
    const legacy = Array.isArray(o.stars) && o.stars.length === LEGACY_TOTAL
    const unlocked = Number.isInteger(o.unlocked) ? o.unlocked : 0
    // 旧存档没有 times 字段；长度对不上（含 30 关旧格式）一律当没有用时记录
    const times = Array.isArray(o.times) && o.times.length === TOTAL ? o.times : []
    const p = normalizeProgress({
      stars: parseStars(o.stars),
      times,
      unlocked: legacy ? fromLegacy(clampLevel(unlocked)) : clampLevel(unlocked),
    })!
    return { ...p, sound: o.sound !== false }
  } catch {
    return { ...normalizeProgress({})!, sound: true }
  }
}

export const sumStars = (s: Progress) => totalStars(s)

/** 取出需要同步到云端的部分 */
export const toProgress = (s: SaveData): Progress => ({ stars: s.stars, times: s.times, unlocked: s.unlocked })

export function useSave() {
  const [save, setSave] = useState<SaveData>(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(save))
  }, [save])
  useEffect(() => {
    audioOn.on = save.sound
  }, [save.sound])

  const recordWin = useCallback((level: number, stars: number, time: number) => {
    // 与服务端同一条规则：不合理的用时只丢弃用时，不影响星级
    const t = time >= MIN_TIME_SEC && time <= MAX_TIME_SEC ? Math.floor(time) : 0
    setSave((s) => ({
      ...s,
      stars: s.stars.map((v, i) => (i === level ? Math.max(v, stars) : v)),
      times: s.times.map((v, i) => (i === level && t ? (v ? Math.min(v, t) : t) : v)),
      unlocked: Math.max(s.unlocked, Math.min(level + 1, TOTAL - 1)),
    }))
  }, [])
  const toggleSound = useCallback(() => setSave((s) => ({ ...s, sound: !s.sound })), [])

  /** 把云端进度并进本地（取并集：星级取大、用时取小），用于启动拉取和 save 返回值 */
  const mergeRemote = useCallback((remote: Progress) => {
    setSave((s) => ({ ...s, ...mergeProgress(s, remote) }))
  }, [])
  /** 切换账号：整体换成别人的进度，本地设置（音效）保留 */
  const replaceProgress = useCallback((p: Progress) => {
    setSave((s) => ({ ...s, ...p }))
  }, [])

  return { save, recordWin, toggleSound, mergeRemote, replaceProgress }
}

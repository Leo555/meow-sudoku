import { useCallback, useEffect, useState } from 'react'
import { audioOn } from '../audio/sfx'
import { PER, TOTAL } from './levels'
import { WORLDS } from './worlds'

export interface SaveData {
  /** 每关星级 0~3 */
  stars: number[]
  /** 已解锁到的最大关卡下标 */
  unlocked: number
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
  const stars = Array(TOTAL).fill(0)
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
    return {
      stars: parseStars(o.stars),
      unlocked: clampLevel(legacy ? fromLegacy(clampLevel(unlocked)) : unlocked),
      sound: o.sound !== false,
    }
  } catch {
    return { stars: Array(TOTAL).fill(0), unlocked: 0, sound: true }
  }
}

export const sumStars = (s: SaveData) => s.stars.reduce((a, b) => a + b, 0)

export function useSave() {
  const [save, setSave] = useState<SaveData>(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(save))
  }, [save])
  useEffect(() => {
    audioOn.on = save.sound
  }, [save.sound])

  const recordWin = useCallback((level: number, stars: number) => {
    setSave((s) => ({
      ...s,
      stars: s.stars.map((v, i) => (i === level ? Math.max(v, stars) : v)),
      unlocked: Math.max(s.unlocked, Math.min(level + 1, TOTAL - 1)),
    }))
  }, [])
  const toggleSound = useCallback(() => setSave((s) => ({ ...s, sound: !s.sound })), [])

  return { save, recordWin, toggleSound }
}

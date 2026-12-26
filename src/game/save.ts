import { useCallback, useEffect, useState } from 'react'
import { audioOn } from '../audio/sfx'
import { TOTAL } from './worlds'

export interface SaveData {
  /** 每关星级 0~3 */
  stars: number[]
  /** 已解锁到的最大关卡下标 */
  unlocked: number
  sound: boolean
}

const KEY = 'meow-sudoku-v1'

function load(): SaveData {
  const def: SaveData = { stars: Array(TOTAL).fill(0), unlocked: 0, sound: true }
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}')
    return {
      stars: Array.isArray(o.stars) && o.stars.length === TOTAL ? o.stars : def.stars,
      unlocked: Number.isInteger(o.unlocked) ? Math.min(Math.max(o.unlocked, 0), TOTAL - 1) : 0,
      sound: o.sound !== false,
    }
  } catch {
    return def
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

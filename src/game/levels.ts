/**
 * 关卡编排：5 个世界 × 每世界 20 关 = 100 关。
 * 关卡下标从 0 开始；所有与「第几关 / 属于哪个世界 / 是不是 Boss」有关的计算都集中在这里。
 */
import { WORLDS } from './worlds'

/** 每个世界的关卡数 */
export const PER = 20
/** 总关卡数 */
export const TOTAL = WORLDS.length * PER

/** 开发模式（vite dev）下允许打开任意关卡，不受解锁进度限制 */
export const isLevelLocked = (level: number, unlocked: number) => !import.meta.env.DEV && level > unlocked

export const worldOf = (level: number) => Math.floor(level / PER)
/** 关卡在所属世界里的序号（0 ~ PER-1） */
export const indexInWorld = (level: number) => level % PER
/** 每个世界的最后一关是 Boss 关 */
export const isBoss = (level: number) => indexInWorld(level) === PER - 1
/** 是不是整个游戏的最后一关 */
export const isFinal = (level: number) => level === TOTAL - 1
/** 是不是某个世界（除第一个外）的开场关 */
export const isWorldOpener = (level: number) => level > 0 && indexInWorld(level) === 0

/** 某关的目标空格数：在所属世界的区间内线性递增 */
export function blanksOf(level: number): number {
  const [lo, hi] = WORLDS[worldOf(level)].blanks
  return Math.round(lo + ((hi - lo) * indexInWorld(level)) / (PER - 1))
}

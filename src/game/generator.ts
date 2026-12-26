import { ALL } from './grid'
import { blanksOf } from './levels'
import { mulberry32, shuffle } from './rng'
import { solve } from './solver'

export interface Puzzle {
  /** 题面，0 表示空格 */
  puz: number[]
  /** 完整解 */
  sol: number[]
  /** 实际挖掉的空格数（可能略少于目标值） */
  blanks: number
}

/**
 * 确定性出题：同一关永远是同一道题。
 * 先随机生成完整终盘，再按随机顺序逐格挖空，每次挖空都校验解仍然唯一。
 */
export function genPuzzle(level: number): Puzzle {
  const target = blanksOf(level)
  const rng = mulberry32(20261226 + level * 7919)

  const sol = solve(Array(81).fill(0), 1, rng).sol!
  const puz = sol.slice()
  let removed = 0
  for (const i of shuffle([...ALL], rng)) {
    if (removed >= target) break
    const v = puz[i]
    puz[i] = 0
    if (solve(puz, 2).count === 1) removed++
    else puz[i] = v
  }
  return { puz, sol, blanks: removed }
}

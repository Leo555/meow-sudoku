import { Bx, Cc, R } from './grid'
import { shuffle } from './rng'

/** 位掩码里 1 的个数（掩码范围 0~511） */
const POP = new Uint8Array(512)
for (let i = 1; i < 512; i++) POP[i] = POP[i >> 1] + (i & 1)

export interface SolveResult {
  /** 找到的解的个数（最多数到 limit） */
  count: number
  /** 第一个解；无解时为 null */
  sol: number[] | null
}

/**
 * 回溯求解（每步选候选数最少的空格）。
 * @param limit 找到多少个解就停止——校验唯一解时传 2 即可
 * @param rng   传入则随机打乱候选顺序，用来生成随机终盘
 */
export function solve(puzzle: number[], limit: number, rng?: () => number): SolveResult {
  const grid = puzzle.slice()
  const rows = Array(9).fill(0)
  const cols = Array(9).fill(0)
  const boxes = Array(9).fill(0)
  for (let i = 0; i < 81; i++) {
    if (!grid[i]) continue
    const b = 1 << (grid[i] - 1)
    rows[R[i]] |= b
    cols[Cc[i]] |= b
    boxes[Bx[i]] |= b
  }

  let count = 0
  let sol: number[] | null = null

  const rec = () => {
    // 找候选数最少的空格
    let best = -1
    let bestMask = 0
    let bestN = 10
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue
      const m = ~(rows[R[i]] | cols[Cc[i]] | boxes[Bx[i]]) & 511
      const n = POP[m]
      if (n < bestN) {
        bestN = n; best = i; bestMask = m
        if (n <= 1) break
      }
    }
    if (best < 0) {
      count++
      if (!sol) sol = grid.slice()
      return
    }
    if (bestN === 0) return

    const digits: number[] = []
    for (let d = 0; d < 9; d++) if (bestMask >> d & 1) digits.push(d)
    if (rng) shuffle(digits, rng)

    for (const d of digits) {
      const b = 1 << d
      grid[best] = d + 1
      rows[R[best]] |= b; cols[Cc[best]] |= b; boxes[Bx[best]] |= b
      rec()
      grid[best] = 0
      rows[R[best]] &= ~b; cols[Cc[best]] &= ~b; boxes[Bx[best]] &= ~b
      if (count >= limit) return
    }
  }
  rec()

  return { count, sol }
}

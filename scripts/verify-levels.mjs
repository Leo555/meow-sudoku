/**
 * 校验全部关卡：每关的题目必须有唯一解、与记录的终盘一致，并统计空格数与出题耗时。
 * 用法：npm run verify:levels
 */
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { genPuzzle } = await server.ssrLoadModule('/src/game/generator.ts')
  const { solve } = await server.ssrLoadModule('/src/game/solver.ts')
  const { TOTAL, PER, blanksOf, worldOf } = await server.ssrLoadModule('/src/game/levels.ts')

  let bad = 0
  let slowest = 0
  const seen = new Set()
  const perWorld = {}

  for (let level = 0; level < TOTAL; level++) {
    const t0 = performance.now()
    const { puz, sol, blanks } = genPuzzle(level)
    const ms = performance.now() - t0
    slowest = Math.max(slowest, ms)

    const res = solve(puz, 2)
    const errors = []
    if (res.count !== 1) errors.push(`解的个数=${res.count}`)
    if (res.sol && res.sol.join('') !== sol.join('')) errors.push('与记录的终盘不一致')
    if (puz.filter((v) => v === 0).length !== blanks) errors.push('blanks 与题面空格数不符')
    const key = puz.join('')
    if (seen.has(key)) errors.push('与其他关题目重复')
    seen.add(key)

    const w = worldOf(level)
    const target = blanksOf(level)
    const s = (perWorld[w] ??= { min: 99, max: 0, short: 0 })
    s.min = Math.min(s.min, blanks)
    s.max = Math.max(s.max, blanks)
    if (blanks < target) s.short++

    if (errors.length) { bad++; console.error(`✗ 第 ${level + 1} 关：${errors.join('；')}`) }
  }

  for (const [w, s] of Object.entries(perWorld)) {
    console.log(`世界 ${+w + 1}：空格 ${s.min}–${s.max}，未达目标空格数的关卡 ${s.short}/${PER}`)
  }
  console.log(`共 ${TOTAL} 关，最慢出题 ${slowest.toFixed(0)}ms，${bad ? `${bad} 关有问题` : '全部通过 ✓'}`)
  process.exitCode = bad ? 1 : 0
} finally {
  await server.close()
}

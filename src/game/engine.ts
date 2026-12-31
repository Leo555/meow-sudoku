/**
 * 数独游戏规则引擎：全部是纯函数，输入旧状态，输出新状态 + 需要 UI 响应的事件。
 * 音效、猫咪表情、粒子等副作用由 Game 组件根据事件去触发。
 */
import { genPuzzle } from './generator'
import { ALL, Bx, Cc, R, peers } from './grid'
import { worldOf } from './levels'

export interface UndoItem { i: number; v: number; n: number }

export interface GameState {
  level: number
  world: number
  sol: number[]
  given: boolean[]
  grid: number[]
  /** 每格笔记，bit0~bit8 对应数字 1~9 */
  notes: number[]
  sel: number
  lives: number
  hints: number
  hintsUsed: number
  mistakes: number
  note: boolean
  undo: UndoItem[]
  time: number
  over: boolean
  blanks: number
}

export type GameEvent =
  | { t: 'wrong'; i: number }
  | { t: 'lose' }
  | { t: 'correct'; i: number; viaHint: boolean }
  | { t: 'units'; count: number; cells: { j: number; dist: number }[] }
  | { t: 'digit'; d: number }
  | { t: 'solved' }
  | { t: 'hint'; i: number }
  | { t: 'noHint' }
  | { t: 'locked' }
  | { t: 'noteSet' }
  | { t: 'erase' }
  | { t: 'undo' }
  | { t: 'noteMode'; on: boolean }

export interface Result { g: GameState; ev: GameEvent[] }

const none = (g: GameState): Result => ({ g, ev: [] })
const withUndo = (g: GameState, i: number): UndoItem[] => {
  const u = [...g.undo, { i, v: g.grid[i], n: g.notes[i] }]
  return u.length > 200 ? u.slice(-200) : u
}

export function createGame(level: number): GameState {
  const { puz, sol, blanks } = genPuzzle(level)
  return {
    level, world: worldOf(level), sol,
    given: puz.map((v) => v !== 0), grid: puz.slice(), notes: Array(81).fill(0),
    sel: -1, lives: 3, hints: 3, hintsUsed: 0, mistakes: 0,
    note: false, undo: [], time: 0, over: false, blanks,
  }
}

export function select(g: GameState, i: number): GameState {
  return g.over ? g : { ...g, sel: i }
}

/** 填入一个正确数字后的收尾：清笔记、检查行/列/宫完成、检查通关 */
function afterCorrect(g: GameState, i: number, viaHint: boolean, ev: GameEvent[]): Result {
  const bit = 1 << (g.grid[i] - 1)
  const notes = g.notes.map((n, j) => (peers(i, j) ? n & ~bit : n))
  let ng: GameState = { ...g, notes }
  ev.push({ t: 'correct', i, viaHint })

  const done = (u: number[]) => u.every((j) => ng.grid[j] === ng.sol[j])
  const units = [
    ALL.filter((j) => R[j] === R[i]),
    ALL.filter((j) => Cc[j] === Cc[i]),
    ALL.filter((j) => Bx[j] === Bx[i]),
  ].filter(done)
  const solved = ng.grid.every((v, k) => v === ng.sol[k])

  if (solved) {
    ng = { ...ng, over: true }
    ev.push({ t: 'solved' })
  } else if (units.length) {
    const seen = new Set<number>()
    const cells: { j: number; dist: number }[] = []
    for (const u of units) for (const j of u) {
      if (seen.has(j)) continue
      seen.add(j)
      cells.push({ j, dist: Math.abs(R[j] - R[i]) + Math.abs(Cc[j] - Cc[i]) })
    }
    ev.push({ t: 'units', count: units.length, cells })
  } else {
    const d = ng.grid[i]
    if (ng.grid.filter((v, k) => v === d && ng.sol[k] === d).length === 9) ev.push({ t: 'digit', d })
  }
  return { g: ng, ev }
}

/** 空格 i 的候选数字：排除同行/列/宫里已正确填入的数字 */
function candidates(g: GameState, i: number): number[] {
  let used = 0
  for (const j of ALL) {
    if (j !== i && g.grid[j] && g.grid[j] === g.sol[j] && peers(i, j)) used |= 1 << (g.grid[j] - 1)
  }
  const out: number[] = []
  for (let d = 1; d <= 9; d++) if (!(used & (1 << (d - 1)))) out.push(d)
  return out
}

/** 选中空格所在行/列/宫已有 8 个数字时，返回可填的候选数字；否则返回 1~9 */
export function allowedDigits(g: GameState): number[] {
  const i = g.sel
  if (g.over || i < 0 || g.given[i] || g.grid[i]) return [1, 2, 3, 4, 5, 6, 7, 8, 9]
  const count = (pred: (j: number) => boolean) => ALL.reduce((n, j) => n + (j !== i && g.grid[j] && pred(j) ? 1 : 0), 0)
  const nearly = count((j) => R[j] === R[i]) === 8
    || count((j) => Cc[j] === Cc[i]) === 8
    || count((j) => Bx[j] === Bx[i]) === 8
  return nearly ? candidates(g, i) : [1, 2, 3, 4, 5, 6, 7, 8, 9]
}

export function input(g: GameState, d: number): Result {
  if (g.over || g.lives <= 0 || g.sel < 0 || g.given[g.sel]) return none(g)
  if (!allowedDigits(g).includes(d)) return none(g)
  const i = g.sel
  if (g.grid[i] && g.grid[i] === g.sol[i]) return none(g)

  if (g.note) {
    if (g.grid[i]) return none(g)
    const notes = g.notes.slice()
    notes[i] ^= 1 << (d - 1)
    return { g: { ...g, notes, undo: withUndo(g, i) }, ev: [{ t: 'noteSet' }] }
  }
  if (g.grid[i] === d) return none(g)

  const grid = g.grid.slice(); grid[i] = d
  const notes = g.notes.slice(); notes[i] = 0
  const ng: GameState = { ...g, grid, notes, undo: withUndo(g, i) }

  if (d !== g.sol[i]) {
    const lives = g.lives - 1
    const ev: GameEvent[] = [{ t: 'wrong', i }]
    if (lives <= 0) ev.push({ t: 'lose' })
    return { g: { ...ng, lives, mistakes: g.mistakes + 1 }, ev }
  }
  return afterCorrect(ng, i, false, [])
}

export function erase(g: GameState): Result {
  if (g.over || g.sel < 0 || g.given[g.sel]) return none(g)
  const i = g.sel
  if (g.grid[i] && g.grid[i] === g.sol[i]) return { g, ev: [{ t: 'locked' }] }
  if (!g.grid[i] && !g.notes[i]) return none(g)
  const grid = g.grid.slice(); grid[i] = 0
  const notes = g.notes.slice(); notes[i] = 0
  return { g: { ...g, grid, notes, undo: withUndo(g, i) }, ev: [{ t: 'erase' }] }
}

export function undo(g: GameState): Result {
  if (g.over || !g.undo.length) return none(g)
  const u = g.undo[g.undo.length - 1]
  const grid = g.grid.slice(); grid[u.i] = u.v
  const notes = g.notes.slice(); notes[u.i] = u.n
  return { g: { ...g, grid, notes, sel: u.i, undo: g.undo.slice(0, -1) }, ev: [{ t: 'undo' }] }
}

export function toggleNote(g: GameState): Result {
  const on = !g.note
  return { g: { ...g, note: on }, ev: [{ t: 'noteMode', on }] }
}

export function hint(g: GameState): Result {
  if (g.over) return none(g)
  if (g.hints <= 0) return { g, ev: [{ t: 'noHint' }] }
  let t = g.sel
  if (t < 0 || g.given[t] || g.grid[t] === g.sol[t]) {
    const c = ALL.filter((j) => g.grid[j] !== g.sol[j])
    if (!c.length) return none(g)
    t = c[Math.floor(Math.random() * c.length)]
  }
  const grid = g.grid.slice(); grid[t] = g.sol[t]
  const notes = g.notes.slice(); notes[t] = 0
  const ng: GameState = { ...g, grid, notes, sel: t, hints: g.hints - 1, hintsUsed: g.hintsUsed + 1, undo: withUndo(g, t) }
  return afterCorrect(ng, t, true, [{ t: 'hint', i: t }])
}

/* ---------- 派生数据 ---------- */
export const calcStars = (g: GameState) => {
  let s = 3
  if (g.mistakes > 0) s--
  if (g.hintsUsed >= 2) s--
  return Math.max(1, s)
}
/** 每个数字已正确填入的个数（下标 1~9） */
export const digitCounts = (g: GameState) => {
  const c = Array(10).fill(0)
  g.grid.forEach((v, i) => { if (v && v === g.sol[i]) c[v]++ })
  return c as number[]
}
export const progress = (g: GameState) => {
  const filled = g.grid.reduce((a, v, i) => a + (v && v === g.sol[i] && !g.given[i] ? 1 : 0), 0)
  return filled / g.blanks
}
export const fmtTime = (s: number) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')

/** 方向键移动选中格（环绕） */
export function moveSel(sel: number, key: string): number {
  const s = sel < 0 ? 40 : sel
  let r = R[s], c = Cc[s]
  if (key === 'ArrowUp') r = (r + 8) % 9
  if (key === 'ArrowDown') r = (r + 1) % 9
  if (key === 'ArrowLeft') c = (c + 8) % 9
  if (key === 'ArrowRight') c = (c + 1) % 9
  return r * 9 + c
}

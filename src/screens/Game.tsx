import { useCallback, useEffect, useRef, useState } from 'react'
import { Board, type CellAnim } from '../components/Board'
import { CatView, type CatHandle } from '../components/CatView'
import { FishIcon } from '../components/FishIcon'
import { EraserIcon, LeafCorner, MiniCat, PencilIcon, UndoIcon } from '../components/icons'
import { Modal } from '../components/Modal'
import { NumberPad } from '../components/NumberPad'
import { useToast } from '../components/toastContext'
import { WoodSign } from '../components/WoodSign'
import * as E from '../game/engine'
import { PER, TOTAL, WORLDS, worldOf } from '../game/worlds'
import { AC, sfx } from '../audio/sfx'
import { FX, pick } from '../fx/particles'
import { FishIcons } from '../three/fishIcons'
import { Stage } from '../three/stage'

interface Props {
  level: number
  onWin(level: number, stars: number): void
  onStart(level: number): void
  onExit(): void
}

type Result =
  | { kind: 'win'; stars: number; time: number; mistakes: number; hintsUsed: number }
  | { kind: 'lose' }

const LIFE_COLORS = ['#e8a24a', '#cdbba2', '#aab5c6']

/** 结算弹窗里的星星：依次弹出并配音 */
function StarRow({ count }: { count: number }) {
  const [got, setGot] = useState(0)
  const refs = useRef<(HTMLSpanElement | null)[]>([])
  useEffect(() => {
    const ids = Array.from({ length: count }, (_, i) =>
      window.setTimeout(() => {
        setGot(i + 1)
        sfx.star(i)
        const r = refs.current[i]?.getBoundingClientRect()
        if (r) FX.sparkle(r.left + r.width / 2, r.top + r.height / 2, 22)
      }, 500 + i * 450))
    return () => ids.forEach(clearTimeout)
  }, [count])
  return (
    <div className="stars">
      {[0, 1, 2].map((i) => (
        <span key={i} ref={(e) => { refs.current[i] = e }} className={i < got ? 'got' : ''}>⭐</span>
      ))}
    </div>
  )
}

function ResultCat({ world, mood }: { world: number; mood: 'dance' | 'sad' }) {
  const ref = useRef<CatHandle>(null)
  useEffect(() => { if (mood === 'dance') ref.current?.hop(0.5, 0.8, 1) }, [mood])
  return <CatView ref={ref} className="mc" world={world} mood={mood} dist={10.4} />
}

export function Game({ level, onWin, onStart, onExit }: Props) {
  const world = worldOf(level)
  const toast = useToast()
  const [g, setG] = useState(() => E.createGame(level))
  const [bubble, setBubble] = useState(() => ({
    k: 0,
    text: level % PER === 0 && level > 0 ? `来到新世界啦！我是${WORLDS[world].cat}~`
      : E.isBoss(level) ? '这是本世界的最终关，加油！' : '一起加油，我陪着你~',
  }))
  const [anim, setAnim] = useState<CellAnim>({})
  const [result, setResult] = useState<Result | null>(null)
  const cat = useRef<CatHandle>(null)
  const boardEl = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])

  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }, [])
  const say = useCallback((text: string, mood?: 'happy' | 'sad') => {
    setBubble((b) => ({ text, k: b.k + 1 }))
    if (mood) cat.current?.setMood(mood, 1.8)
  }, [])
  const cellCenter = (i: number) => {
    const r = boardEl.current?.children[i]?.getBoundingClientRect()
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
  }
  const sparkle = (i: number, n: number) => { const p = cellCenter(i); if (p) FX.sparkle(p.x, p.y, n) }
  const bump = (i: number, cls: 'put' | 'shake' | 'wave') => {
    setAnim((a) => ({ ...a, [i]: { cls, k: (a[i]?.k ?? 0) + 1 } }))
    const k = (anim[i]?.k ?? 0) + 1
    later(() => setAnim((a) => {
      if (!a[i] || a[i].k > k) return a
      const n = { ...a }; delete n[i]; return n
    }), 800)
  }

  /* ---------- 开局 / 清理 ---------- */
  useEffect(() => {
    cat.current?.setMood('normal'); cat.current?.hop(0.5, 0.6, 1)
    const pending = timers.current
    return () => { pending.forEach(clearTimeout); Stage.clear() }
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => setG((s) => (s.over || document.hidden ? s : { ...s, time: s.time + 1 })), 1000)
    return () => clearInterval(id)
  }, [])

  const pct = E.progress(g)
  useEffect(() => { FishIcons.speed = pct }, [pct])

  /* ---------- 通关 / 失败 ---------- */
  const win = (s: E.GameState) => {
    const stars = E.calcStars(s)
    const last = E.isBoss(level), all = level === TOTAL - 1
    onWin(level, stars)
    cat.current?.setMood('dance'); say('通关啦！！！太厉害了喵~')
    // 3D 特效；WebGL 不可用时退回 2D 粒子
    if (!Stage.play(world, { last, all })) FX[all ? 'grand' : WORLDS[world].fx]()
    FX.sparkle(innerWidth / 2, innerHeight / 2, 30)
    if (last || all) sfx.grand(); else sfx.win(world)
    later(() => setResult({ kind: 'win', stars, time: s.time, mistakes: s.mistakes, hintsUsed: s.hintsUsed }), 2150)
  }
  const lose = () => {
    setG((s) => ({ ...s, over: true }))
    sfx.lose()
    setResult({ kind: 'lose' })
  }

  /* ---------- 引擎事件 → 音效 / 动画 / 猫咪反应 ---------- */
  const handle = ({ g: ng, ev }: E.Result) => {
    for (const e of ev) {
      switch (e.t) {
        case 'wrong':
          sfx.wrong(); bump(e.i, 'shake'); sparkle(e.i, 6)
          if (ng.lives > 0) say(pick(['喵？这个数字不对哦', '再想想看~', '小心，猫爪滑了！']), 'sad')
          break
        case 'lose': say('呜呜…猫咪没耐心了', 'sad'); later(lose, 800); break
        case 'correct': {
          if (!e.viaHint) { sfx.place(); cat.current?.hop(0.28, 0.4, 0) }
          bump(e.i, 'put'); sparkle(e.i, 7)
          const p = cellCenter(e.i); if (p) FX.hearts(p.x, p.y, 2)
          if (ev.length === 1 && Math.random() < 0.15) say(pick(['不错不错~', '喵呜！', '好眼力！']), 'happy')
          break
        }
        case 'units':
          sfx.chime(e.count)
          e.cells.forEach(({ j, dist }) => later(() => { bump(j, 'wave'); sparkle(j, 4) }, dist * 45))
          say(pick(['整齐！这一组完成啦 ✨', '喵~漂亮！', '太棒了，继续保持！']), 'happy')
          cat.current?.hop(0.6, 0.6, 1)
          break
        case 'digit': sfx.digit(); toast(`数字 ${e.d} 全部找齐啦！`); say(`${e.d} 全部到位！`, 'happy'); break
        case 'hint': sfx.hint(); FishIcons.flop(); say('喵~给你一条小鱼干提示！', 'happy'); sparkle(e.i, 18); break
        case 'noHint': toast('小鱼干吃完啦 🐟'); break
        case 'locked': toast('正确的数字已经锁定啦'); break
        case 'noteSet': sfx.note(); break
        case 'erase': case 'undo': sfx.erase(); break
        case 'noteMode': sfx.note(); toast(e.on ? '笔记模式：开 ✏️' : '笔记模式：关'); break
        case 'solved': win(ng); break
      }
    }
  }
  const run = (r: E.Result) => { setG(r.g); handle(r) }

  const onSelect = (i: number) => { if (g.over) return; sfx.tap(); setG(E.select(g, i)) }
  const onDigit = (d: number) => { AC(); run(E.input(g, d)) }
  const onErase = () => run(E.erase(g))
  const onUndo = () => run(E.undo(g))
  const onNote = () => run(E.toggleNote(g))
  const onHint = () => run(E.hint(g))

  /* ---------- 键盘 ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (g.over || result) return
      const k = e.key
      if (k >= '1' && k <= '9') { AC(); run(E.input(g, +k)) }
      else if (k === 'Backspace' || k === 'Delete' || k === '0') run(E.erase(g))
      else if (k.toLowerCase() === 'n') run(E.toggleNote(g))
      else if (k.toLowerCase() === 'z') run(E.undo(g))
      else if (k.toLowerCase() === 'h') run(E.hint(g))
      else if (k.startsWith('Arrow')) { e.preventDefault(); onSelect(E.moveSel(g.sel, k)) }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  /* ---------- 渲染 ---------- */
  const w = WORLDS[world]
  const next = Math.min(level + 1, TOTAL - 1)
  const last = E.isBoss(level), all = level === TOTAL - 1

  return (
    <section className={`screen on w${world}`} id="game">
      <div className="gtop">
        <button className="btn ghost small" onClick={onExit}>←</button>
        <WoodSign small>
          <div className="gtitle">
            <b>第 {level + 1} 关</b>
            <span>{w.name} · {(level % PER) + 1}/{PER}{last ? ' 👑' : ''}</span>
          </div>
        </WoodSign>
        <div className="gright">
          <div className="lives">
            {[0, 1, 2].map((i) => <MiniCat key={i} color={LIFE_COLORS[world % 3]} className={i < g.lives ? '' : 'lost'} />)}
          </div>
          <div className="timer">{E.fmtTime(g.time)}</div>
        </div>
      </div>

      <div className="mrow">
        <CatView ref={cat} world={world} dist={9.4} />
        <div key={bubble.k} className="bubble pop">{bubble.text}</div>
      </div>

      <div className="prog">
        <div className="bar" style={{ width: Math.max(pct * 100, 2) + '%' }} />
        <div className="cat" style={{ left: `calc(${Math.min(pct * 100, 96)}% * .93 + 8px)` }}><MiniCat color="#e8a24a" /></div>
        <FishIcon kind="prog" className="fish" />
      </div>

      <Board g={g} anim={anim} onSelect={onSelect} boardRef={boardEl}>
        <span className="leafc a"><LeafCorner /></span>
        <span className="leafc b"><LeafCorner /></span>
      </Board>

      <div className="tools">
        <button className="tool" onClick={onUndo}><span className="ic"><UndoIcon /></span>撤销</button>
        <button className="tool" onClick={onErase}><span className="ic"><EraserIcon /></span>擦除</button>
        <button className={'tool' + (g.note ? ' on' : '')} onClick={onNote}><span className="ic"><PencilIcon /></span>笔记</button>
        <button className="tool" onClick={onHint}>
          <span className={'ic' + (g.hints <= 0 ? ' empty' : '')}><FishIcon kind="hint" /></span>小鱼干
          <span className="badge">{g.hints}</span>
        </button>
      </div>

      <NumberPad counts={E.digitCounts(g)} onPick={onDigit} />

      {result?.kind === 'win' && (
        <Modal world={world}>
          <ResultCat world={world} mood="dance" />
          <h2>{all ? '喵王加冕！' : last ? '世界通关！' : '通关啦！喵~'}</h2>
          <StarRow count={result.stars} />
          {all && <div className="banner">👑 恭喜！你已成为数独喵王！全部 30 关通关！</div>}
          {last && !all && (
            <div className="banner">🎉 世界通关！解锁新场景：{WORLDS[worldOf(next)].name}（伙伴：{WORLDS[worldOf(next)].cat}）</div>
          )}
          <div className="stat">
            <span className="pill sky">⏱ {E.fmtTime(result.time)}</span>
            <span className="pill pink">失误 {result.mistakes}</span>
            <span className="pill butter">小鱼干 {result.hintsUsed}</span>
          </div>
          <p>{result.stars === 3 ? '完美表现！猫咪给你点个赞 🐾' : result.stars === 2 ? '很不错，再少一点失误就是满星啦' : '通关就是胜利，下次争取更多星星~'}</p>
          <div className="row">
            {!all && <button className="btn" onClick={() => { AC(); sfx.tap(); onStart(next) }}>下一关 ➜</button>}
            <button className="btn ghost" onClick={() => { AC(); sfx.tap(); onStart(level) }}>再玩一次</button>
            <button className="btn ghost" onClick={() => { AC(); sfx.tap(); onExit() }}>选关</button>
          </div>
        </Modal>
      )}
      {result?.kind === 'lose' && (
        <Modal world={world} tone="sad">
          <ResultCat world={world} mood="sad" />
          <h2 style={{ color: '#8a6a62' }}>猫咪累趴了…</h2>
          <p>3 次机会都用完啦，别灰心，换个思路再来一次！</p>
          <div className="row">
            <button className="btn" onClick={() => { AC(); sfx.tap(); onStart(level) }}>再试一次</button>
            <button className="btn ghost" onClick={() => { AC(); sfx.tap(); onExit() }}>选关</button>
          </div>
        </Modal>
      )}
    </section>
  )
}

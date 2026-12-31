import { useCallback, useEffect, useRef, useState } from 'react'
import { Board, type CellAnim } from '../../components/Board'
import { CatView, type CatHandle } from '../../components/CatView'
import { FishIcon } from '../../components/FishIcon'
import { EraserIcon, LeafCorner, MiniCat, PencilIcon, UndoIcon } from '../../components/icons'
import { NumberPad } from '../../components/NumberPad'
import { useToast } from '../../components/toastContext'
import { WoodSign } from '../../components/WoodSign'
import * as E from '../../game/engine'
import { isBoss, isFinal, isWorldOpener, worldOf } from '../../game/levels'
import { WORLDS } from '../../game/worlds'
import { AC, sfx } from '../../audio/sfx'
import { FX, pick } from '../../fx/particles'
import { FishIcons } from '../../three/fishIcons'
import { Stage } from '../../three/stage'
import { LoseModal, WinModal, type GameResult } from './ResultModals'
import { Modal } from '../../components/Modal'
import { useEasterEgg } from './useEasterEgg'
import { useGameKeys } from './useGameKeys'
import { useLeaveGuard } from './useLeaveGuard'

interface Props {
  level: number
  onWin(level: number, stars: number, time: number): void
  onStart(level: number): void
  onExit(): void
}

const LIFE_COLORS = ['#e8a24a', '#cdbba2', '#aab5c6']

export function Game({ level, onWin, onStart, onExit }: Props) {
  const world = worldOf(level)
  const w = WORLDS[world]
  const boss = isBoss(level)
  const toast = useToast()
  const [g, setG] = useState(() => E.createGame(level))
  const [bubble, setBubble] = useState(() => ({
    k: 0,
    text: isWorldOpener(level) ? `来到新世界啦！我是${w.cat}~`
      : boss ? '这是本世界的最终关，加油！' : '一起加油，我陪着你~',
  }))
  const [anim, setAnim] = useState<CellAnim>({})
  const [result, setResult] = useState<GameResult | null>(null)
  const [reveal, setReveal] = useState(false)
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
    const last = boss, all = isFinal(level)
    onWin(level, stars, s.time)
    cat.current?.setMood('dance'); say('通关啦！！！太厉害了喵~')
    // 3D 特效；WebGL 不可用时退回 2D 粒子
    if (!Stage.play(world, { last, all })) FX[all ? 'grand' : w.fx]()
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

  useGameKeys(!g.over && !result, {
    digit: onDigit,
    erase: onErase,
    note: onNote,
    undo: onUndo,
    hint: onHint,
    move: (k) => onSelect(E.moveSel(g.sel, k)),
  })

  /* ---------- 彩蛋：右上角连点 10 次显示答案 ---------- */
  useEasterEgg(
    !g.over && !result,
    () => { setReveal(true); sfx.hint(); toast('✨ 答案已显示') },
    (left) => toast(left <= 3 ? `✨ 还差 ${left} 次！` : '发现隐藏热区 · 继续连点试试看'),
  )

  /* ---------- 移动端下拉刷新 / 边缘侧滑二次确认 ---------- */
  const guard = useLeaveGuard(!g.over && !result)

  /* ---------- 渲染 ---------- */
  return (
    <section className={`screen on w${world}`} id="game">
      <div className="gtop">
        <button className="btn ghost small" onClick={onExit}>←</button>
        <WoodSign small>
          <div className="gtitle">
            <b>第 {level + 1} 关</b>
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
        <CatView ref={cat} world={world} dist={13.9} />
        <div key={bubble.k} className="bubble pop">{bubble.text}</div>
      </div>

      <div className="prog">
        <div className="bar" style={{ width: Math.max(pct * 100, 2) + '%' }} />
        <div className="cat" style={{ left: `calc(${Math.min(pct * 100, 96)}% * .93 + 8px)` }}><MiniCat color="#e8a24a" /></div>
        <FishIcon kind="prog" className="fish" />
      </div>

      {reveal && !g.over && (
        <button className="btn small reveal-close" onClick={() => setReveal(false)}>✕ 关闭答案</button>
      )}

      <Board g={g} anim={anim} onSelect={onSelect} boardRef={boardEl} reveal={reveal && !g.over}>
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

      <NumberPad counts={E.digitCounts(g)} allowed={E.allowedDigits(g)} onPick={onDigit} />

      {result?.kind === 'win' && <WinModal level={level} result={result} onStart={onStart} onExit={onExit} />}
      {result?.kind === 'lose' && <LoseModal level={level} onStart={onStart} onExit={onExit} />}

      {guard.pending && (
        <Modal world={world}>
          <h2 style={{ marginTop: 14 }}>{guard.pending === 'reload' ? '要刷新页面吗？' : '要退出这一关吗？'}</h2>
          <p>
            {guard.pending === 'reload'
              ? '下拉可能触发浏览器刷新，当前进度还没有同步到云端。'
              : '边缘侧滑可能触发浏览器返回，当前进度还没有同步到云端。'}
          </p>
          <div className="row">
            <button className="btn ghost" onClick={() => { AC(); sfx.tap(); guard.cancel() }}>继续游戏</button>
            <button className="btn" onClick={() => { AC(); guard.confirm() }}>
              {guard.pending === 'reload' ? '刷新页面' : '返回上一页'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

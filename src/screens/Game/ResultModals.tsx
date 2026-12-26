import { useEffect, useRef, useState } from 'react'
import { CatView, type CatHandle } from '../../components/CatView'
import { Modal } from '../../components/Modal'
import { AC, sfx } from '../../audio/sfx'
import { FX } from '../../fx/particles'
import { fmtTime } from '../../game/engine'
import { TOTAL, isBoss, isFinal, worldOf } from '../../game/levels'
import { WORLDS } from '../../game/worlds'

export type GameResult =
  | { kind: 'win'; stars: number; time: number; mistakes: number; hintsUsed: number }
  | { kind: 'lose' }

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

interface ModalProps {
  level: number
  onStart(level: number): void
  onExit(): void
}

const tapThen = (fn: () => void) => () => { AC(); sfx.tap(); fn() }

export function WinModal({ level, result, onStart, onExit }: ModalProps & { result: Extract<GameResult, { kind: 'win' }> }) {
  const world = worldOf(level)
  const boss = isBoss(level)
  const final = isFinal(level)
  const next = Math.min(level + 1, TOTAL - 1)
  const nextWorld = WORLDS[worldOf(next)]

  return (
    <Modal world={world}>
      <ResultCat world={world} mood="dance" />
      <h2>{final ? '喵王加冕！' : boss ? '世界通关！' : '通关啦！喵~'}</h2>
      <StarRow count={result.stars} />
      {final && <div className="banner">👑 恭喜！你已成为数独喵王！全部 {TOTAL} 关通关！</div>}
      {boss && !final && (
        <div className="banner">🎉 世界通关！解锁新场景：{nextWorld.name}（伙伴：{nextWorld.cat}）</div>
      )}
      <div className="stat">
        <span className="pill sky">⏱ {fmtTime(result.time)}</span>
        <span className="pill pink">失误 {result.mistakes}</span>
        <span className="pill butter">小鱼干 {result.hintsUsed}</span>
      </div>
      <p>{result.stars === 3 ? '完美表现！猫咪给你点个赞 🐾' : result.stars === 2 ? '很不错，再少一点失误就是满星啦' : '通关就是胜利，下次争取更多星星~'}</p>
      <div className="row">
        {!final && <button className="btn" onClick={tapThen(() => onStart(next))}>下一关 ➜</button>}
        <button className="btn ghost" onClick={tapThen(() => onStart(level))}>再玩一次</button>
        <button className="btn ghost" onClick={tapThen(onExit)}>选关</button>
      </div>
    </Modal>
  )
}

export function LoseModal({ level, onStart, onExit }: ModalProps) {
  const world = worldOf(level)
  return (
    <Modal world={world} tone="sad">
      <ResultCat world={world} mood="sad" />
      <h2 style={{ color: '#8a6a62' }}>猫咪累趴了…</h2>
      <p>3 次机会都用完啦，别灰心，换个思路再来一次！</p>
      <div className="row">
        <button className="btn" onClick={tapThen(() => onStart(level))}>再试一次</button>
        <button className="btn ghost" onClick={tapThen(onExit)}>选关</button>
      </div>
    </Modal>
  )
}

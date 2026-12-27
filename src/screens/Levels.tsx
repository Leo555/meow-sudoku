import { Fragment, useEffect, useRef } from 'react'
import { CatView } from '../components/CatView'
import { DownArrow, FaceIcon, PawIcon } from '../components/icons'
import { WoodSign } from '../components/WoodSign'
import { sumStars, type SaveData } from '../game/save'
import { PER, TOTAL, isBoss, isLevelLocked } from '../game/levels'
import { WORLDS } from '../game/worlds'
import { AC, sfx } from '../audio/sfx'

interface Props { save: SaveData; onStart(level: number): void; onBack(): void }

export function Levels({ save, onStart, onBack }: Props) {
  const list = useRef<HTMLDivElement>(null)

  // 进入页面后，滚动到当前关卡
  useEffect(() => {
    const id = window.setTimeout(() => {
      list.current?.querySelector('.cur')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, 120)
    return () => clearTimeout(id)
  }, [])

  return (
    <section className="screen on" id="levels">
      <div className="topbar">
        <button className="btn ghost small" onClick={onBack}>← 返回</button>
        <div className="total-stars">⭐ {sumStars(save)} / {TOTAL * 3}</div>
      </div>
      <WoodSign>
        <span className="pawbadge"><PawIcon /></span>
        <b style={{ fontSize: 22 }}>喵喵世界地图</b>
        <span className="faceb"><FaceIcon /></span>
      </WoodSign>

      <div id="worldList" ref={list}>
        {WORLDS.map((w, wi) => {
          const locked = isLevelLocked(wi * PER, save.unlocked)
          const got = save.stars.slice(wi * PER, wi * PER + PER).reduce((a, b) => a + b, 0)
          return (
            <Fragment key={wi}>
              {wi > 0 && <DownArrow />}
              <div className={`wcard w${wi}${locked ? ' locked' : ''}`}>
                <div className="tag"><i>✦</i>L{wi + 1} · {w.name}</div>
                <CatView className="wslot" world={wi} island mood={locked ? 'sleep' : 'normal'} />
                <div className="zzz"><b>z</b><b>z</b><b>Z</b></div>
                <div className="desc">{locked ? '💤 通关上一个世界后解锁' : w.tip}</div>
                <div className="lv-grid">
                  {Array.from({ length: PER }, (_, i) => {
                    const l = wi * PER + i
                    const lock = isLevelLocked(l, save.unlocked)
                    const st = save.stars[l]
                    const cls = 'lv' + (lock ? ' lock' : l === save.unlocked ? ' cur' : st ? ' done' : '')
                    return (
                      <button key={l} className={cls} onClick={lock ? undefined : () => { AC(); sfx.tap(); onStart(l) }}>
                        {lock ? '🔒' : l + 1}
                        {!lock && st > 0 && <small>{'★'.repeat(st)}{'☆'.repeat(3 - st)}</small>}
                        {isBoss(l) && <span className="boss">👑</span>}
                      </button>
                    )
                  })}
                </div>
                <div className="badges">
                  <span className="pill mint">🧩 空格 {w.blanks[0]}–{w.blanks[1]}</span>
                  <span className="pill pink">⭐ {got}/{PER * 3}</span>
                </div>
              </div>
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}

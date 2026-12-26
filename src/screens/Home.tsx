import { useState } from 'react'
import { CatView } from '../components/CatView'
import { Modal } from '../components/Modal'
import { FaceIcon, PawIcon } from '../components/icons'
import { WoodSign } from '../components/WoodSign'
import type { SaveData } from '../game/save'
import { TOTAL, worldOf } from '../game/levels'
import { AC, sfx } from '../audio/sfx'

interface Props {
  save: SaveData
  nick: string | null
  onStart(level: number): void
  onLevels(): void
  onRank(): void
  onAccount(): void
  onToggleSound(): void
}

export function Home({ save, nick, onStart, onLevels, onRank, onAccount, onToggleSound }: Props) {
  const [help, setHelp] = useState(false)
  const cur = Math.min(save.unlocked, TOTAL - 1)
  const world = worldOf(cur)

  return (
    <section className="screen on" id="home">
      <button className="acct" onClick={() => { AC(); sfx.tap(); onAccount() }}>🐱 {nick ?? '设置昵称'}</button>
      <WoodSign>
        <span className="pawbadge"><PawIcon /></span>
        <h1 className="logo">
          {[...'喵喵数独'].map((c, i) => <span key={i} style={{ animationDelay: `${i * 0.14}s` }}>{c}</span>)}
        </h1>
        <span className="faceb"><FaceIcon /></span>
      </WoodSign>
      <div className="stage-home"><CatView world={world} island /></div>
      <div className="hint">👆 摸摸我、拖一拖，我会转圈圈哦</div>
      <div className="btns">
        <button className="btn" onClick={() => { AC(); onStart(cur) }}>
          {save.unlocked > 0 ? `继续冒险 · 第 ${cur + 1} 关` : '开始冒险'}
        </button>
        <button className="btn ghost" onClick={() => { AC(); onLevels() }}>选择关卡</button>
        <button className="btn ghost" onClick={() => { AC(); sfx.tap(); onRank() }}>🏆 排行榜</button>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setHelp(true)}>玩法</button>
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => { onToggleSound(); AC(); sfx.place() }}>
            {save.sound ? '🔊 音效开' : '🔇 音效关'}
          </button>
        </div>
      </div>

      {help && (
        <Modal world={world}>
          <h2 style={{ marginTop: 14 }}>怎么玩？🐾</h2>
          <ul>
            <li>每行、每列、每个 3×3 宫格都要填入 1~9，且不能重复</li>
            <li>填错会失去一只小猫的耐心（共 3 次机会）</li>
            <li>✏️ 笔记模式可以标记候选数字</li>
            <li>🐟 小鱼干可以帮你揭晓一个格子（每关 3 个）</li>
            <li>少失误、少提示，可获得 3 颗星 ⭐</li>
            <li>小猫的眼睛会跟着你的手指转，点它、拖它还会有惊喜</li>
            <li>每通关一个世界，会解锁新的微缩小岛和更炫的 3D 特效</li>
            <li>键盘：数字键填入，方向键移动，N 笔记，Z 撤销，H 提示</li>
          </ul>
          <div className="row"><button className="btn" onClick={() => { AC(); sfx.tap(); setHelp(false) }}>知道啦</button></div>
        </Modal>
      )}
    </section>
  )
}

import { useEffect, useState, type ReactNode } from 'react'
import { TOTAL_LEVELS, type LevelBoard, type LevelRankItem, type OverallBoard, type OverallRankItem } from '../../shared/types'
import { fetchLevel, fetchOverall } from '../account/cloud'
import { FaceIcon, PawIcon } from '../components/icons'
import { WoodSign } from '../components/WoodSign'
import { fmtTime } from '../game/engine'
import { PER, TOTAL, worldOf } from '../game/levels'
import { WORLDS } from '../game/worlds'
import { AC, sfx } from '../audio/sfx'

interface Props {
  code: string | null
  nick: string | null
  /** 打开时关卡榜默认显示的关卡（0 起） */
  initialLevel: number
  onBack(): void
  onAccount(): void
}

type Tab = 'overall' | 'level'
type Board = OverallBoard | LevelBoard

const MEDAL = ['🥇', '🥈', '🥉']

function Row({ rank, nick, isMe, children }: { rank: number; nick: string; isMe: boolean; children: ReactNode }) {
  return (
    <div className={'rk' + (isMe ? ' me' : '')}>
      <span className="no">{rank <= 3 ? MEDAL[rank - 1] : rank}</span>
      <span className="nm">{nick}{isMe && <i>我</i>}</span>
      <span className="mt">{children}</span>
    </div>
  )
}

function OverallRow({ x }: { x: OverallRankItem }) {
  return (
    <Row rank={x.rank} nick={x.nick} isMe={x.isMe}>
      <b>{x.cleared}</b>/{TOTAL} 关 · ⭐{x.stars}
    </Row>
  )
}

function LevelRow({ x }: { x: LevelRankItem }) {
  return (
    <Row rank={x.rank} nick={x.nick} isMe={x.isMe}>
      <b>⏱ {fmtTime(x.time)}</b> · {'★'.repeat(x.stars)}
    </Row>
  )
}

export function Leaderboard({ code, nick, initialLevel, onBack, onAccount }: Props) {
  const [tab, setTab] = useState<Tab>('overall')
  const [level, setLevel] = useState(Math.min(initialLevel, TOTAL - 1) + 1) // 1 起
  const [reload, setReload] = useState(0)
  // 每次请求的标识；结果带着标识回来，对不上就说明还在加载（避免在 effect 里同步 setState）
  const reqKey = `${tab}:${level}:${code}:${reload}`
  const [res, setRes] = useState<{ key: string; board: Board | null } | null>(null)

  useEffect(() => {
    let off = false
    const req = tab === 'overall' ? fetchOverall(code) : fetchLevel(level, code)
    void req.then((board) => { if (!off) setRes({ key: reqKey, board }) })
    return () => { off = true }
  }, [tab, level, code, reload, reqKey])

  const loading = res?.key !== reqKey
  const board = !loading ? res.board : null

  const pick = (t: Tab) => { AC(); sfx.tap(); setTab(t) }
  const step = (d: number) => { AC(); sfx.tap(); setLevel((l) => Math.min(TOTAL_LEVELS, Math.max(1, l + d))) }

  const items = board ? (board.items as (OverallRankItem | LevelRankItem)[]) : []
  const me = board?.me ?? null
  const meOutside = !!me && !items.some((x) => x.isMe)

  const renderRow = (x: OverallRankItem | LevelRankItem) =>
    board!.type === 'overall' ? <OverallRow key={x.rank} x={x as OverallRankItem} /> : <LevelRow key={x.rank} x={x as LevelRankItem} />

  return (
    <section className="screen on" id="rank">
      <div className="topbar">
        <button className="btn ghost small" onClick={onBack}>← 返回</button>
        <button className="btn ghost small" onClick={onAccount}>🐱 {nick ?? '设置昵称'}</button>
      </div>
      <WoodSign>
        <span className="pawbadge"><PawIcon /></span>
        <b style={{ fontSize: 22 }}>喵喵排行榜</b>
        <span className="faceb"><FaceIcon /></span>
      </WoodSign>

      <div className="rank-wrap">
        <div className="tabs">
          <button className={'tab' + (tab === 'overall' ? ' on' : '')} onClick={() => pick('overall')}>🏆 综合榜</button>
          <button className={'tab' + (tab === 'level' ? ' on' : '')} onClick={() => pick('level')}>⏱ 速通榜</button>
        </div>

        {tab === 'level' && (
          <div className="picker">
            <button className="btn ghost small" disabled={level <= 1} onClick={() => step(-1)}>◀</button>
            <select className="input" value={level} onChange={(e) => setLevel(+e.target.value)}>
              {Array.from({ length: TOTAL_LEVELS }, (_, i) => (
                <option key={i} value={i + 1}>第 {i + 1} 关 · {WORLDS[worldOf(i)].name} {(i % PER) + 1}/{PER}</option>
              ))}
            </select>
            <button className="btn ghost small" disabled={level >= TOTAL_LEVELS} onClick={() => step(1)}>▶</button>
          </div>
        )}

        {!nick && (
          <button className="rk-tip" onClick={onAccount}>🐾 还没有昵称，设置后才能上榜 →</button>
        )}

        <div className="rank-list">
          {loading && <div className="rk-empty">榜单加载中…</div>}
          {!loading && !board && (
            <div className="rk-empty">
              榜单暂时加载不出来
              <div><button className="btn small" onClick={() => setReload((n) => n + 1)}>重试</button></div>
            </div>
          )}
          {board && items.length === 0 && (
            <div className="rk-empty">
              {tab === 'overall' ? '还没有人上榜，快来抢第一名！' : '这一关还没有人留下记录，快来抢第一名！'}
            </div>
          )}
          {board && items.map(renderRow)}
          {board && me && meOutside && (
            <>
              <div className="rk-gap">· · ·</div>
              {renderRow(me)}
            </>
          )}
        </div>
        {board && !me && nick && items.length > 0 && (
          <p className="rk-note">{tab === 'overall' ? '通关第一关后就会出现在榜单上' : '通关这一关后就会出现在榜单上'}</p>
        )}
      </div>
    </section>
  )
}

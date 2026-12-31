import type { ReactNode, Ref } from 'react'
import { Bx, Cc, R } from '../game/grid'
import type { GameState } from '../game/engine'
import { hintCandidates } from '../game/engine'

export type CellAnim = Record<number, { cls: 'put' | 'shake' | 'wave'; k: number }>

interface Props {
  g: GameState
  anim: CellAnim
  onSelect(i: number): void
  boardRef: Ref<HTMLDivElement>
  /** 彩蛋：在未完成的格子里淡淡地显示答案 */
  reveal?: boolean
  children?: ReactNode
}

export function Board({ g, anim, onSelect, boardRef, reveal, children }: Props) {
  const s = g.sel
  const sv = s >= 0 ? g.grid[s] : 0
  return (
    <div className="board-wrap">
      <div className="board" ref={boardRef}>
        {g.grid.map((v, i) => {
          const wrong = !!v && !g.given[i] && v !== g.sol[i]
          const a = anim[i]
          const cls = ['cell']
          if (Cc[i] % 3 === 2 && Cc[i] !== 8) cls.push('cr')
          if (R[i] % 3 === 2 && R[i] !== 8) cls.push('cb')
          if ((Math.floor(R[i] / 3) + Math.floor(Cc[i] / 3)) % 2) cls.push('tint')
          cls.push(g.given[i] ? 'given' : v ? 'user' : '')
          if (wrong) cls.push('wrong')
          if (s >= 0) {
            if (i === s) cls.push('sel')
            else if (sv && v === sv && v === g.sol[i]) cls.push('same')
            else if (R[i] === R[s] || Cc[i] === Cc[s] || Bx[i] === Bx[s]) cls.push('peer')
          }
          if (a) cls.push(a.cls)
          const hints = v || g.notes[i] || reveal ? [] : hintCandidates(g, i)
          return (
            <div key={`${i}-${a?.k ?? 0}`} className={cls.filter(Boolean).join(' ')} onClick={() => onSelect(i)}>
              {reveal && v !== g.sol[i] ? (
                <span className="v ghost">{g.sol[i]}</span>
              ) : v ? (
                <span className="v">{v}</span>
              ) : g.notes[i] ? (
                <div className="notes">
                  {Array.from({ length: 9 }, (_, d) => <b key={d}>{(g.notes[i] >> d) & 1 ? d + 1 : ''}</b>)}
                </div>
              ) : hints.length ? (
                <div className={'hint' + (hints.length === 1 ? ' one' : '')}>
                  {Array.from({ length: 9 }, (_, d) => <b key={d}>{hints.includes(d + 1) ? d + 1 : ''}</b>)}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
      {children}
    </div>
  )
}

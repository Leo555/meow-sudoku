import { useEffect, useRef } from 'react'

export interface GameKeyHandlers {
  digit(d: number): void
  erase(): void
  note(): void
  undo(): void
  hint(): void
  /** 方向键移动选中格 */
  move(key: string): void
}

/** 键盘：数字键填入，方向键移动，N 笔记，Z 撤销，H 提示，Backspace/Delete/0 擦除 */
export function useGameKeys(active: boolean, handlers: GameKeyHandlers) {
  // 始终指向最新的 handlers，避免每次渲染都重新绑定事件
  const latest = useRef(handlers)
  useEffect(() => { latest.current = handlers })

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      const h = latest.current
      const k = e.key
      if (k >= '1' && k <= '9') h.digit(+k)
      else if (k === 'Backspace' || k === 'Delete' || k === '0') h.erase()
      else if (k.toLowerCase() === 'n') h.note()
      else if (k.toLowerCase() === 'z') h.undo()
      else if (k.toLowerCase() === 'h') h.hint()
      else if (k.startsWith('Arrow')) { e.preventDefault(); h.move(k) }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [active])
}

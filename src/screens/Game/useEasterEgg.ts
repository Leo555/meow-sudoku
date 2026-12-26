import { useEffect, useRef } from 'react'

const HOTSPOT = 120 // 右上角热区边长（px）
const TARGET_CLICKS = 10
const WINDOW_MS = 8000

/**
 * 彩蛋：在右上角热区 8 秒内连点 10 次，触发 onTrigger（显示答案）。
 * 只用 pointerdown，鼠标与触摸通用。
 */
export function useEasterEgg(enabled: boolean, onTrigger: () => void, onProgress: (left: number) => void) {
  const clicks = useRef<number[]>([])
  const trigger = useRef(onTrigger)
  const progress = useRef(onProgress)
  useEffect(() => { trigger.current = onTrigger; progress.current = onProgress })

  useEffect(() => {
    clicks.current = []
    if (!enabled) return
    const onDown = (e: PointerEvent) => {
      if (e.clientX < window.innerWidth - HOTSPOT || e.clientY > HOTSPOT) return
      const now = Date.now()
      const list = clicks.current.filter((t) => now - t < WINDOW_MS)
      list.push(now)
      clicks.current = list
      const n = list.length
      if (n >= TARGET_CLICKS) {
        clicks.current = []
        trigger.current()
      } else if (n >= 3) {
        progress.current(TARGET_CLICKS - n)
      }
    }
    window.addEventListener('pointerdown', onDown, true)
    return () => window.removeEventListener('pointerdown', onDown, true)
  }, [enabled])
}

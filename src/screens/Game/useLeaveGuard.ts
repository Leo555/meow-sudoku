import { useCallback, useEffect, useRef, useState } from 'react'

/** 下拉刷新 / 边缘侧滑触发的二次确认；active=false（关卡已结束）时不拦截 */
export type LeaveAction = 'reload' | 'leave'

const EDGE = 32 // 屏幕左右边缘宽度
const SWIPE_X = 48 // 侧滑水平阈值
const PULL_Y = 45 // 下拉阈值
const COOLDOWN_MS = 1500

export function useLeaveGuard(active: boolean) {
  const [pending, setPending] = useState<LeaveAction | null>(null)
  const pendingRef = useRef<LeaveAction | null>(null)
  const allowLeave = useRef(false)
  const lastAsk = useRef(0)
  const start = useRef<{ x: number; y: number; edge: boolean; atTop: boolean } | null>(null)

  const ask = useCallback((action: LeaveAction) => {
    if (!active || pendingRef.current || Date.now() - lastAsk.current < COOLDOWN_MS) return
    lastAsk.current = Date.now()
    pendingRef.current = action
    setPending(action)
  }, [active])

  useEffect(() => {
    if (!active) { pendingRef.current = null; return }

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowLeave.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || pendingRef.current) { start.current = null; return }
      const target = e.target as HTMLElement | null
      // 不干扰猫咪拖拽和棋盘/按钮上的正常手势
      if (target?.closest?.('.slot')) { start.current = null; return }
      const t = e.touches[0]
      const screen = document.querySelector<HTMLElement>('.screen.on')
      start.current = {
        x: t.clientX, y: t.clientY,
        edge: t.clientX <= EDGE || t.clientX >= innerWidth - EDGE,
        atTop: !screen || screen.scrollTop <= 0,
      }
    }
    const onMove = (e: TouchEvent) => {
      const s = start.current
      if (!s || e.touches.length !== 1 || pendingRef.current) return
      const t = e.touches[0]
      const dx = t.clientX - s.x, dy = t.clientY - s.y
      const pull = s.atTop && dy > PULL_Y && Math.abs(dy) > Math.abs(dx) * 1.2
      const swipe = s.edge && Math.abs(dx) > SWIPE_X && Math.abs(dx) > Math.abs(dy) * 1.5
      if (pull || swipe) {
        e.preventDefault()
        start.current = null
        ask(pull ? 'reload' : 'leave')
      }
    }
    window.addEventListener('touchstart', onStart, { passive: true, capture: true })
    window.addEventListener('touchmove', onMove, { passive: false, capture: true })
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('touchstart', onStart, true)
      window.removeEventListener('touchmove', onMove, true)
      start.current = null
    }
  }, [active, ask])

  const cancel = useCallback(() => {
    pendingRef.current = null
    start.current = null
    setPending(null)
  }, [])

  const confirm = useCallback(() => {
    const action = pendingRef.current
    pendingRef.current = null
    setPending(null)
    allowLeave.current = true
    if (action === 'reload') location.reload()
    else if (history.state?.meow) history.back()
    else location.hash = '#/'
  }, [])

  return { pending: active ? pending : null, cancel, confirm }
}

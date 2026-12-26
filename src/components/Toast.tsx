import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastCtx } from './toastContext'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('')
  const [on, setOn] = useState(false)
  const timer = useRef(0)
  const toast = useCallback((m: string) => {
    setMsg(m); setOn(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOn(false), 1800)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <ToastCtx value={toast}>
      {children}
      <div className={'toast' + (on ? ' on' : '')}>{msg}</div>
    </ToastCtx>
  )
}

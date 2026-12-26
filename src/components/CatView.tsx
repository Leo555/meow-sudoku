import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { CatSlot } from '../three/catSlot'
import type { Mood } from '../three/types'
import { THREEOK } from '../three/common'

export interface CatHandle {
  setMood(m: Mood, dur?: number): void
  hop(h?: number, dur?: number, spin?: number): void
}

interface Props {
  world: number
  /** 渲染整座微缩小岛（含小猫） */
  island?: boolean
  /** 相机距离，仅单猫模式使用 */
  dist?: number
  mood?: Mood
  className?: string
  ref?: Ref<CatHandle>
}

const FALLBACK = [['#fff1dc', '#c99a6b'], ['#ffb35c', '#c76a12'], ['#4a4458', '#2a2535'], ['#f3e3cf', '#8a6a58'], ['#b9c4d6', '#6b7a94']]

/** 无 WebGL 时的 2D 兜底小猫 */
function CatSVG({ world }: { world: number }) {
  const [fill, stroke] = FALLBACK[world]
  return (
    <svg viewBox="0 0 120 108" style={{ width: '100%', height: '100%' }}>
      <path d="M16 52L20 10L54 34Z" fill={fill} stroke={stroke} strokeWidth="3" />
      <path d="M104 52L100 10L66 34Z" fill={fill} stroke={stroke} strokeWidth="3" />
      <ellipse cx="60" cy="68" rx="47" ry="37" fill={fill} stroke={stroke} strokeWidth="3" />
      <ellipse cx="45" cy="63" rx="6" ry="8" fill="#333" />
      <ellipse cx="75" cy="63" rx="6" ry="8" fill="#333" />
      <path d="M55 73h10l-5 6z" fill="#b8746a" />
    </svg>
  )
}

/** 3D 小猫 / 小岛视图：一个容器 = 一个 WebGL 渲染器，卸载时释放 */
export function CatView({ world, island, dist, mood = 'normal', className = '', ref }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const slot = useRef<CatSlot | null>(null)
  const [failed, setFailed] = useState(!THREEOK)
  const init = useRef({ world, mood })
  useLayoutEffect(() => { init.current = { world, mood } })

  useImperativeHandle(ref, () => ({
    setMood: (m, d) => slot.current?.setMood(m, d),
    hop: (h, d, s) => slot.current?.hop(h, d, s),
  }), [])

  useEffect(() => {
    if (failed || !el.current) return
    const s = new CatSlot(el.current, init.current.world, { island, dist, onFail: () => setFailed(true) })
    s.setMood(init.current.mood)
    slot.current = s
    return () => { s.dispose(); slot.current = null }
  }, [failed, island, dist])

  useEffect(() => { slot.current?.setWorld(world) }, [world])
  useEffect(() => { slot.current?.setMood(mood) }, [mood])

  return (
    <div ref={el} className={('slot ' + className).trim()}>
      {failed && <CatSVG world={world} />}
    </div>
  )
}

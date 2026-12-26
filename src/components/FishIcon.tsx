import { useEffect, useRef } from 'react'
import { FishIcons } from '../three/fishIcons'
import { THREEOK } from '../three/common'

/** 3D 小鱼图标（画在 2D canvas 上）；无 WebGL 时退回 emoji */
export function FishIcon({ kind, className }: { kind: 'prog' | 'hint'; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!ref.current) return
    return FishIcons.register(ref.current, kind)
  }, [kind])
  if (!THREEOK) return <span className={className} style={{ fontSize: 22 }}>🐟</span>
  return <canvas ref={ref} className={className} width={128} height={128} />
}

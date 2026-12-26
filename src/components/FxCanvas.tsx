import { useEffect, useRef } from 'react'
import { attachFx } from '../fx/particles'

/** 全屏 2D 粒子画布（点击火花、爱心等小反馈） */
export function FxCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (ref.current) attachFx(ref.current) }, [])
  return <canvas id="fx" ref={ref} />
}

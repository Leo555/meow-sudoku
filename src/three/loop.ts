import { slots } from './catSlot'
import { FishIcons } from './fishIcons'
import { Stage } from './stage'

let started = false

/** 全局唯一的渲染循环：小猫/小岛、UI 小鱼、通关 3D 舞台 */
export function startLoop() {
  if (started) return
  started = true
  let last = performance.now()
  const frame = (now: number) => {
    requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = now / 1000
    for (const s of slots) s.render(t, dt)
    FishIcons.frame(t, dt)
    if (Stage.running) Stage.step(dt, t)
  }
  requestAnimationFrame(frame)
}

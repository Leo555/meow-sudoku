import * as THREE from 'three'
import { THREEOK, addLights, clamp } from './common'
import { makeCatRig } from './catRig'
import { buildDiorama } from './diorama'
import { AC, meow } from '../audio/sfx'
import { FX } from '../fx/particles'
import type { Diorama, Mood, RigLike } from './types'

export const slots = new Set<CatSlot>()
/** 全局指针位置：小猫的眼睛会跟着它转 */
const P = { x: 0, y: 0, t: -1e9 }
if (typeof window !== 'undefined') {
  P.x = innerWidth / 2; P.y = innerHeight / 2
  for (const ev of ['pointermove', 'pointerdown'])
    addEventListener(ev, (e) => { const p = e as PointerEvent; P.x = p.clientX; P.y = p.clientY; P.t = performance.now() }, { passive: true })
}

export interface CatSlotOptions {
  /** true：渲染整座 3D 微缩小岛（含小猫）；false：只渲染小猫 */
  island?: boolean
  dist?: number
  /** WebGL 不可用或初始化失败时回调，外层改用 SVG 兜底 */
  onFail?: () => void
}

/** 一个 DOM 容器对应一个 WebGL 渲染器：显示 3D 小猫或小猫+小岛 */
export class CatSlot {
  ok = false
  w: number
  mood: Mood = 'normal'
  private el: HTMLElement
  private dist: number
  private isl: boolean
  private spin = 0
  private dragging = false
  private dm: Diorama | null = null
  private r!: THREE.WebGLRenderer
  private scene!: THREE.Scene
  private cam!: THREE.PerspectiveCamera
  private rig!: RigLike
  private W = 0
  private H = 0
  private abort = new AbortController()

  constructor(el: HTMLElement, w: number, o: CatSlotOptions = {}) {
    this.el = el; this.w = w
    this.dist = o.dist ?? 8
    this.isl = !!o.island
    if (!THREEOK) { o.onFail?.(); return }
    try {
      const r = (this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }))
      r.setClearColor(0x000000, 0)
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
      el.appendChild(r.domElement)
      this.scene = new THREE.Scene(); addLights(this.scene)
      this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
      this.cam.position.set(0, 0.5, this.dist); this.cam.lookAt(0, 0.2, 0)
      this.build(w)
      this.ok = true
      slots.add(this)
      this.bind()
    } catch {
      this.dispose()
      o.onFail?.()
    }
  }

  private build(w: number) {
    this.w = w
    this.rig?.root.parent?.remove(this.rig.root)
    if (this.dm) { this.scene.remove(this.dm.group); this.dm = null }
    this.rig = makeCatRig(w)
    if (this.isl) {
      const U = (this.dm = buildDiorama(w))
      this.scene.add(U.group)
      const sc = U.catScale, root = this.rig.root
      root.scale.setScalar(sc)
      root.position.set(U.catPos.x, 1.31 * sc, U.catPos.z)
      U.group.add(root)
      this.W = 0 // 触发下一帧重新取景
    } else this.scene.add(this.rig.root)
  }

  setWorld(w: number) { if (this.ok && w !== this.w) this.build(w) }
  setMood(m: Mood, dur = 0) { this.mood = m; if (this.ok) this.rig.setMood(m, dur) }
  hop(h?: number, d?: number, s?: number) { if (this.ok) this.rig.hop(h, d, s) }

  /** 让整座小岛完整入镜 */
  private fit() {
    const U = this.dm!, t = Math.tan((15 * Math.PI) / 180), asp = this.cam.aspect
    const d = Math.max(U.halfH / t, U.halfW / (t * asp)) * 1.04, el = 0.5
    this.cam.position.set(0, U.cy + Math.sin(el) * d, Math.cos(el) * d)
    this.cam.lookAt(0, U.cy, 0)
  }

  private bind() {
    const el = this.el, signal = this.abort.signal
    let sx = 0, moved = 0
    el.addEventListener('pointerdown', (e) => {
      this.dragging = true; sx = e.clientX; moved = 0
      try { el.setPointerCapture(e.pointerId) } catch { /* ignore */ }
    }, { signal })
    el.addEventListener('pointermove', (e) => {
      if (!this.dragging) return
      const dx = e.clientX - sx; sx = e.clientX; moved += Math.abs(dx)
      if (this.isl) this.spin += dx * 0.012; else this.rig.yaw += dx * 0.013
    }, { signal })
    el.addEventListener('pointerup', () => {
      if (!this.dragging) return
      this.dragging = false
      if (moved < 6) this.tap()
    }, { signal })
    el.addEventListener('pointercancel', () => { this.dragging = false }, { signal })
  }

  private tap() {
    AC(); meow(0, 0.95 + Math.random() * 0.45)
    this.rig.hop(0.6, 0.6, Math.random() < 0.4 ? 1 : 0)
    if (this.rig.mood !== 'dance') this.rig.setMood('happy', 1.3)
    const r = this.el.getBoundingClientRect()
    FX.sparkle(r.left + r.width / 2, r.top + r.height * 0.4, 14)
    this.rig.look.x = 0
  }

  render(t: number, dt: number) {
    const el = this.el
    if (!this.ok || !el.isConnected || el.getClientRects().length === 0) return
    const rc = el.getBoundingClientRect()
    if (rc.bottom < 0 || rc.top > innerHeight) return
    const W = el.clientWidth, H = el.clientHeight
    if (!W || !H) return
    if (W !== this.W || H !== this.H) {
      this.W = W; this.H = H
      this.r.setSize(W, H, false)
      this.cam.aspect = W / H; this.cam.updateProjectionMatrix()
      if (this.isl) this.fit()
    }
    const rig = this.rig
    if (performance.now() - P.t > 4000) {
      rig.lookT.x = Math.sin(t * 0.5 + this.w) * 0.6
      rig.lookT.y = Math.sin(t * 0.37) * 0.3
    } else {
      const cx = rc.left + rc.width / 2, cy = rc.top + rc.height * 0.4
      rig.lookT.x = clamp((P.x - cx) / 280, -1, 1)
      rig.lookT.y = clamp(-(P.y - cy) / 280, -1, 1)
    }
    if (!this.dragging) { rig.yaw *= Math.max(0, 1 - dt * 4); this.spin *= Math.max(0, 1 - dt * 3) }
    if (this.dm) {
      this.dm.group.rotation.y = this.spin + (this.w === 2 ? 0.5 : 0.22) + Math.sin(t * 0.35) * 0.07
      this.dm.update(t)
    }
    rig.update(t, dt)
    this.r.render(this.scene, this.cam)
  }

  dispose() {
    slots.delete(this)
    this.abort.abort()
    this.ok = false
    try { this.r?.dispose(); this.r?.forceContextLoss(); this.r?.domElement.remove() } catch { /* ignore */ }
  }
}

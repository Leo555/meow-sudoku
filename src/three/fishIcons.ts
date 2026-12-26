import * as THREE from 'three'
import { THREEOK, addLights, mat } from './common'
import { buildFish } from './fishModel'

type Kind = 'prog' | 'hint'
interface Target {
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  f: { g: THREE.Group; tail: THREE.Group }
  kind: Kind
  yaw: number
  ph: number
  flopT: number
}

/** UI 小图标：共用一个 WebGL 渲染器，把 3D 小鱼画到多个 2D canvas 上 */
class FishIconsImpl {
  ok = false
  /** 进度 0~1，进度条上的鱼越接近终点游得越快 */
  speed = 0
  private inited = false
  private r!: THREE.WebGLRenderer
  private scene!: THREE.Scene
  private cam!: THREE.PerspectiveCamera
  private targets = new Set<Target>()

  private init() {
    this.inited = true
    if (!THREEOK) return
    try {
      const r = (this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }))
      r.setClearColor(0, 0); r.setSize(128, 128, false); r.setPixelRatio(1)
      this.scene = new THREE.Scene(); addLights(this.scene)
      this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30)
      this.cam.position.set(0, 0.2, 6.4); this.cam.lookAt(0, 0, 0)
      this.ok = true
    } catch { this.ok = false }
  }

  /** 注册一个 canvas，返回注销函数 */
  register(cv: HTMLCanvasElement, kind: Kind): () => void {
    if (!this.inited) this.init()
    const ctx = cv.getContext('2d')
    if (!this.ok || !ctx) return () => {}
    const f = buildFish(kind === 'prog' ? '#6f9bbd' : '#e0944a', (c: string) => mat(c, 0.45))
    f.g.visible = false
    this.scene.add(f.g)
    const T: Target = { cv, ctx, f, kind, yaw: kind === 'prog' ? -0.55 : -0.6, ph: Math.random() * 6, flopT: -1 }
    this.targets.add(T)
    return () => { this.targets.delete(T); this.scene.remove(f.g) }
  }

  /** 用掉一个小鱼干时，按钮上的鱼翻个身 */
  flop() { for (const T of this.targets) if (T.kind === 'hint') T.flopT = 0 }

  frame(t: number, dt: number) {
    if (!this.ok) return
    for (const T of this.targets) {
      if (!T.cv.isConnected || T.cv.getClientRects().length === 0) continue
      const sp = T.kind === 'prog' ? 3.5 + this.speed * 2.5 : 3
      for (const o of this.targets) o.f.g.visible = o === T
      let oy = Math.sin(t * 2 + T.ph) * 0.06
      const rz = Math.sin(t * sp + T.ph) * 0.07
      let rotFlop = 0
      if (T.flopT >= 0) {
        T.flopT += dt
        const p = T.flopT / 0.7
        if (p >= 1) T.flopT = -1
        else { oy += Math.sin(p * Math.PI) * 0.55; rotFlop = p * Math.PI * 2 }
      }
      const g = T.f.g
      g.position.y = oy
      g.rotation.set(0, T.yaw + Math.sin(t * sp * 0.5 + T.ph) * 0.18, rz - rotFlop)
      T.f.tail.rotation.y = Math.sin(t * sp + T.ph) * 0.55
      this.r.render(this.scene, this.cam)
      T.ctx.clearRect(0, 0, 128, 128)
      T.ctx.drawImage(this.r.domElement, 0, 0)
    }
  }
}
export const FishIcons = new FishIconsImpl()

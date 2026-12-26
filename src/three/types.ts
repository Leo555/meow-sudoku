import type { Group, Vector3 } from 'three'

export type Mood = 'normal' | 'happy' | 'sad' | 'sleep' | 'dance'

/** 小猫模型对外暴露的接口（模型本身为命令式 three.js 代码） */
export interface RigLike {
  root: Group
  mood: Mood
  look: { x: number; y: number }
  lookT: { x: number; y: number }
  yaw: number
  extraYaw: number
  setMood(m: Mood, dur?: number): void
  hop(h?: number, dur?: number, spin?: number): void
  update(t: number, dt: number): void
}

export interface Diorama {
  group: Group
  catPos: Vector3
  catScale: number
  halfW: number
  halfH: number
  cy: number
  update(t: number): void
}

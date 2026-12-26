export interface World {
  name: string
  /** 世界里的猫咪伙伴 */
  cat: string
  /** 通关时的 2D 粒子特效（WebGL 不可用时的降级方案） */
  fx: 'confetti' | 'fishrain' | 'fireworks' | 'pawfountain' | 'grand'
  /** 本世界第一关到最后一关的空格数区间，关卡内按线性插值 */
  blanks: [number, number]
  tip: string
}

/** 世界数量与 3D 场景、猫模型、CSS 主题（.w0 ~ .w4）一一对应 */
export const WORLDS: World[] = [
  { name: '桌面小摆件', cat: '奶油', fx: 'confetti', blanks: [30, 35], tip: '一块小草坪，一只打盹的小猫，和一盏暖暖的路灯。' },
  { name: '治愈小角落', cat: '橘座', fx: 'fishrain', blanks: [35, 40], tip: '有小亭子、小水洼和一只小兔子，慢慢放松~' },
  { name: '完整小沙盘', cat: '墨墨', fx: 'fireworks', blanks: [40, 46], tip: '小屋、水车、池塘与篱笆，世界开始热闹起来。' },
  { name: '双岛联动场景', cat: '暹暹', fx: 'pawfountain', blanks: [46, 52], tip: '两座小岛靠索桥相连，瀑布落下，题目更烧脑。' },
  { name: '全景微缩世界', cat: '喵王', fx: 'grand', blanks: [51, 57], tip: '风车、钟楼、小火车与热气球，终极挑战！' },
]

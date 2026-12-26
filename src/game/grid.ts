/** 9×9 棋盘的几何常量：每个格子（0~80）所在的行、列、宫 */
export const R: number[] = []
export const Cc: number[] = []
export const Bx: number[] = []

for (let i = 0; i < 81; i++) {
  R[i] = Math.floor(i / 9)
  Cc[i] = i % 9
  Bx[i] = Math.floor(R[i] / 3) * 3 + Math.floor(Cc[i] / 3)
}

/** 0~80 的全部格子下标 */
export const ALL: readonly number[] = [...Array(81).keys()]

/** 两个格子是否同行 / 同列 / 同宫 */
export const peers = (a: number, b: number) => R[a] === R[b] || Cc[a] === Cc[b] || Bx[a] === Bx[b]

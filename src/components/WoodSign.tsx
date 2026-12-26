import type { ReactNode } from 'react'

/** 挂绳木牌：标题 / 关卡名 */
export function WoodSign({ small, children }: { small?: boolean; children: ReactNode }) {
  return (
    <div className={'sign' + (small ? ' small' : '')}>
      <div className="plank">{children}</div>
    </div>
  )
}

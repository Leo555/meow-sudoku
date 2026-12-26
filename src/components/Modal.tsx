import { type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** 弹窗：用 portal 挂到 body，并带上世界主题色 class */
export function Modal({ world, tone = '', children }: { world: number; tone?: string; children: ReactNode }) {
  return createPortal(
    <div className={'w' + world}>
      <div className="mask on">
        <div className={('modal ' + tone).trim()}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export const PawIcon = () => (
  <svg viewBox="0 0 44 44">
    <circle cx="22" cy="22" r="21" fill="#4a3a30" />
    <g fill="#fff">
      <ellipse cx="22" cy="28" rx="8" ry="6.5" />
      <ellipse cx="11.5" cy="21" rx="3.4" ry="4.4" />
      <ellipse cx="18" cy="14.5" rx="3.4" ry="4.6" />
      <ellipse cx="26" cy="14.5" rx="3.4" ry="4.6" />
      <ellipse cx="32.5" cy="21" rx="3.4" ry="4.4" />
    </g>
  </svg>
)

export const FaceIcon = () => (
  <svg viewBox="0 0 44 44">
    <path d="M6 24L8 6L18 13Z M38 24L36 6L26 13Z" fill="#fff" stroke="#d9c5a5" strokeWidth="2" strokeLinejoin="round" />
    <ellipse cx="22" cy="26" rx="17" ry="14" fill="#fff" stroke="#d9c5a5" strokeWidth="2" />
    <ellipse cx="15.5" cy="25" rx="2" ry="2.6" fill="#4a3a30" />
    <ellipse cx="28.5" cy="25" rx="2" ry="2.6" fill="#4a3a30" />
    <ellipse cx="11" cy="30" rx="3" ry="1.8" fill="#f9c6d0" />
    <ellipse cx="33" cy="30" rx="3" ry="1.8" fill="#f9c6d0" />
    <path d="M20 29.5q2 2 4 0" fill="none" stroke="#4a3a30" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

/** 生命 / 进度条上的小猫头 */
export const MiniCat = ({ color, className }: { color: string; className?: string }) => (
  <svg viewBox="0 0 30 28" className={className}>
    <path d="M3 12L5 2L12 7Z M27 12L25 2L18 7Z" fill={color} stroke="#5b4636" strokeWidth="1.8" strokeLinejoin="round" />
    <ellipse cx="15" cy="16" rx="12" ry="10" fill={color} stroke="#5b4636" strokeWidth="1.8" />
    <ellipse cx="10.5" cy="15" rx="1.6" ry="2.2" fill="#3a2a24" />
    <ellipse cx="19.5" cy="15" rx="1.6" ry="2.2" fill="#3a2a24" />
    <path d="M13.5 19q1.5 1.6 3 0" fill="none" stroke="#3a2a24" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)

/** 棋盘角落的小叶子 */
export const LeafCorner = () => (
  <svg viewBox="0 0 44 44">
    <g fill="#9bd186" stroke="#6fa75e" strokeWidth="2.2">
      <path d="M6 34q-2-18 16-24q8 14-16 24z" />
      <path d="M20 38q-2-12 12-20q6 12-12 20z" />
    </g>
    <circle cx="34" cy="10" r="4.5" fill="#fbe0e6" stroke="#e7a9b8" strokeWidth="2" />
  </svg>
)

/** 选关页世界之间的黄色箭头（朝下） */
export const DownArrow = () => (
  <svg className="arrow" viewBox="0 0 46 34" style={{ transform: 'rotate(90deg)', margin: '-2px 0' }}>
    <path d="M6 11h18V4l16 13-16 13v-7H6z" fill="#ffd36a" stroke="#e2b24f" strokeWidth="2.5" strokeLinejoin="round" />
  </svg>
)

export const UndoIcon = () => (
  <svg viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="14" fill="#d6eaf8" />
    <path d="M11 13h9a5 5 0 010 10h-6" fill="none" stroke="#5b4636" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 8.5L9.5 13l4.5 4.5" fill="none" stroke="#5b4636" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const EraserIcon = () => (
  <svg viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="14" fill="#fbdde4" />
    <g transform="rotate(-35 16 16)">
      <rect x="7" y="11" width="18" height="10" rx="3" fill="#fff" stroke="#5b4636" strokeWidth="2.2" />
      <path d="M15 11v10" stroke="#5b4636" strokeWidth="2.2" />
      <rect x="7" y="11" width="8" height="10" rx="3" fill="#f6a8b8" stroke="#5b4636" strokeWidth="2.2" />
    </g>
  </svg>
)

export const PencilIcon = () => (
  <svg viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="14" fill="#fbecb8" />
    <g transform="rotate(45 16 16)">
      <rect x="12.5" y="4" width="7" height="16" rx="2" fill="#f7c85f" stroke="#5b4636" strokeWidth="2.2" />
      <path d="M12.5 20l3.5 6 3.5-6z" fill="#fde6c8" stroke="#5b4636" strokeWidth="2.2" strokeLinejoin="round" />
    </g>
  </svg>
)

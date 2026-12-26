import { useState } from 'react'

const Leaf = () => (
  <svg width="150" height="150" viewBox="0 0 150 150">
    <path d="M0 8C40 8 70 30 84 70" fill="none" stroke="#7fb36d" strokeWidth="5" strokeLinecap="round" />
    <path d="M0 40C25 40 48 56 60 84" fill="none" stroke="#7fb36d" strokeWidth="4" strokeLinecap="round" />
    <g fill="#9bd186" stroke="#6fa75e" strokeWidth="2.5">
      <path d="M30 14q22-4 24 18q-22 4-24-18z" />
      <path d="M58 30q22 0 20 22q-20 0-20-22z" />
      <path d="M76 62q20 6 12 26q-20-6-12-26z" />
      <path d="M8 52q18-6 24 12q-18 6-24-12z" />
      <path d="M36 70q18-2 18 16q-16 2-18-16z" />
    </g>
    <circle cx="22" cy="26" r="5" fill="#fbe0e6" stroke="#e7a9b8" strokeWidth="2" />
    <circle cx="64" cy="22" r="4" fill="#fff4c4" stroke="#e2b24f" strokeWidth="2" />
  </svg>
)

const rand = (n: number) => Array.from({ length: n }, () => ({
  left: Math.random() * 96 + '%', top: Math.random() * 96 + '%', delay: -Math.random() * 7 + 's', size: Math.random(),
}))

/** 全局背景装饰：四角藤蔓、闪烁星星、淡淡的猫爪印 */
export function Decor() {
  const [sparks] = useState(() => rand(9))
  const [paws] = useState(() => rand(8))
  return (
    <>
      <div className="deco">
        <div style={{ position: 'absolute', left: -6, top: 0, opacity: 0.9 }}><Leaf /></div>
        <div style={{ position: 'absolute', right: -6, bottom: 0, transform: 'rotate(180deg)', opacity: 0.9 }}><Leaf /></div>
      </div>
      <div className="paws">
        {sparks.map((p, i) => (
          <span key={'s' + i} className="sp" style={{ left: p.left, top: p.top, animationDelay: p.delay, fontSize: 12 + p.size * 16 }}>✦</span>
        ))}
        {paws.map((p, i) => (
          <span key={'p' + i} className="pw" style={{ left: p.left, top: p.top, animationDelay: p.delay, fontSize: 22 + p.size * 20 }}>🐾</span>
        ))}
      </div>
    </>
  )
}

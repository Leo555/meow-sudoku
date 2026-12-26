/**
 * 本机身份：8 位编号 + 昵称缓存，都放 localStorage。
 * 编号用 crypto 随机数 + 拒绝采样生成（无模偏、不可预测）。
 */
import { CODE_ALPHABET, CODE_LENGTH, isValidCode, isValidNick } from '../../shared/types'

const CODE_KEY = 'meow-sudoku-code'
const NICK_KEY = 'meow-sudoku-nick'

export function generateCode(): string {
  const n = CODE_ALPHABET.length
  // 小于 256 的 n 的最大整数倍；超出的随机字节丢弃，避免取模偏差
  const cutoff = Math.floor(256 / n) * n
  const out: string[] = []
  const buf = new Uint8Array(CODE_LENGTH * 2)
  while (out.length < CODE_LENGTH) {
    crypto.getRandomValues(buf)
    for (let i = 0; i < buf.length && out.length < CODE_LENGTH; i++) {
      if (buf[i] < cutoff) out.push(CODE_ALPHABET[buf[i] % n])
    }
  }
  return out.join('')
}

/** 读取本机编号，没有就生成并保存 */
export function loadOrCreateCode(): string {
  try {
    const saved = localStorage.getItem(CODE_KEY)
    if (saved && isValidCode(saved)) return saved
  } catch { /* 隐私模式等：退化为本次会话有效 */ }
  const fresh = generateCode()
  saveCode(fresh)
  return fresh
}

export function saveCode(code: string) {
  try { localStorage.setItem(CODE_KEY, code) } catch { /* ignore */ }
}

export function loadNick(): string | null {
  try {
    const v = localStorage.getItem(NICK_KEY)
    return v && isValidNick(v) ? v : null
  } catch {
    return null
  }
}

export function saveNick(nick: string | null) {
  try {
    if (nick === null) localStorage.removeItem(NICK_KEY)
    else localStorage.setItem(NICK_KEY, nick)
  } catch { /* ignore */ }
}

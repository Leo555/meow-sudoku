/**
 * 本机身份：手机号（账号标识）+ 昵称缓存，都放 localStorage。
 * 手机号由玩家主动输入，没有手机号时返回 null（此时不同步、不上榜）。
 * 旧版的 8 位随机编号格式不合法，会被当作未登录。
 */
import { isValidCode, isValidNick } from '../../shared/types'

const CODE_KEY = 'meow-sudoku-code'
const NICK_KEY = 'meow-sudoku-nick'

export function loadCode(): string | null {
  try {
    const saved = localStorage.getItem(CODE_KEY)
    return saved && isValidCode(saved) ? saved : null
  } catch {
    return null
  }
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

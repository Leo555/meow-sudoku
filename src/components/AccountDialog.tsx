import { useState, type KeyboardEvent } from 'react'
import { NICK_MAX_LENGTH, isValidCode, isValidNick } from '../../shared/types'
import { AC, sfx } from '../audio/sfx'
import type { AdoptResult } from '../account/useAccount'
import type { NickResult } from '../account/cloud'
import { nickErrorMessage } from '../account/messages'
import { Modal } from './Modal'
import { useToast } from './toastContext'

interface Props {
  /** gate：首次进入的账号门槛（可跳过）；settings：首页打开的账号设置 */
  mode: 'gate' | 'settings'
  world: number
  code: string
  nick: string | null
  onSetNick(nick: string): Promise<NickResult>
  onAdopt(code: string): Promise<AdoptResult>
  /** gate：跳过；settings：关闭 */
  onClose(): void
}

type View = 'welcome' | 'summary' | 'nick' | 'recover'

const tap = (fn: () => void) => () => { AC(); sfx.tap(); fn() }

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function AccountDialog({ mode, world, code, nick, onSetNick, onAdopt, onClose }: Props) {
  const toast = useToast()
  const home: View = mode === 'gate' ? 'welcome' : 'summary'
  const [view, setView] = useState<View>(home)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const go = (v: View) => { setText(''); setView(v) }

  const submitNick = async () => {
    const v = text.trim()
    if (!isValidNick(v)) return toast('昵称需 1~12 个字')
    setBusy(true)
    const r = await onSetNick(v)
    setBusy(false)
    if (!r.ok) return toast(nickErrorMessage(r.error, r.retryAfterSec))
    sfx.win(world)
    toast(`欢迎你，${v} 🐾`)
    // gate 模式下昵称一设置，父组件就会卸载本弹窗；settings 模式回到摘要
    go('summary')
  }

  const submitRecover = async () => {
    const v = text.trim()
    if (!isValidCode(v)) return toast('编号是 8 位字母或数字')
    setBusy(true)
    const r = await onAdopt(v)
    setBusy(false)
    if (r === 'notfound') return toast('没找到这个编号，或者请求太频繁了')
    if (r === 'invalid') return toast('编号格式不对')
    toast('已恢复进度 ✨')
    go('summary')
  }

  const copy = async () => {
    toast((await copyText(code)) ? '编号已复制' : '复制失败，请手动记下编号')
  }

  const enter = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); fn() }
  }

  return (
    <Modal world={world}>
      {view === 'welcome' && (
        <>
          <h2 style={{ marginTop: 14 }}>欢迎来到喵喵数独 🐾</h2>
          <p>起个昵称就能登上排行榜啦，换设备也能用编号找回进度。</p>
          <div className="stack">
            <button className="btn" onClick={tap(() => go('nick'))}>设置昵称</button>
            <button className="btn ghost" onClick={tap(() => go('recover'))}>输入编号恢复进度</button>
            <button className="btn ghost small" onClick={tap(onClose)}>先玩一会儿，稍后再说</button>
          </div>
        </>
      )}

      {view === 'summary' && (
        <>
          <h2 style={{ marginTop: 14 }}>我的账号</h2>
          <div className="stat">
            {nick ? <span className="pill butter">🐱 {nick}</span> : <span className="pill lav">还没有昵称 · 不会上榜</span>}
          </div>
          <p style={{ marginBottom: 2 }}>我的编号</p>
          <div className="codebox">{code}</div>
          <p className="fine">在别的设备输入这个编号就能找回进度。请妥善保管，知道编号的人可以修改你的进度。</p>
          <div className="row">
            <button className="btn small" onClick={tap(copy)}>复制编号</button>
            <button className="btn ghost small" onClick={tap(() => go('nick'))}>{nick ? '改昵称' : '设置昵称'}</button>
            <button className="btn ghost small" onClick={tap(() => go('recover'))}>切换账号</button>
          </div>
          <div className="row">
            <button className="btn ghost" onClick={tap(onClose)}>关闭</button>
          </div>
        </>
      )}

      {view === 'nick' && (
        <>
          <h2 style={{ marginTop: 14 }}>{nick ? '改昵称' : '设置昵称'}</h2>
          <p>1~12 个字，中英文、数字、emoji 都可以<br />昵称会显示在排行榜上</p>
          <input
            className="input" autoFocus value={text} placeholder="例如：奶油的铲屎官"
            maxLength={NICK_MAX_LENGTH * 2} spellCheck={false} autoComplete="off"
            onChange={(e) => setText(e.target.value)} onKeyDown={enter(submitNick)}
          />
          {nick && <p className="fine">改名后 7 天内不能再改，请想好再提交。</p>}
          <div className="row">
            <button className="btn ghost" disabled={busy} onClick={tap(() => go(home))}>返回</button>
            <button className="btn" disabled={busy || !isValidNick(text.trim())} onClick={submitNick}>{busy ? '提交中…' : '确定'}</button>
          </div>
        </>
      )}

      {view === 'recover' && (
        <>
          <h2 style={{ marginTop: 14 }}>{mode === 'gate' ? '恢复进度' : '切换账号'}</h2>
          <p>输入之前使用过的 8 位编号<br />进度和昵称会一起同步过来</p>
          <input
            className="input mono" autoFocus value={text} placeholder="例如 A3kPm7B5"
            maxLength={16} spellCheck={false} autoComplete="off" autoCapitalize="off"
            onChange={(e) => setText(e.target.value)} onKeyDown={enter(submitRecover)}
          />
          {mode === 'settings' && (
            <p className="fine">切换后本机进度会换成该编号的进度。当前编号 <b className="mono">{code}</b>，想回来的话请先记下。</p>
          )}
          <div className="row">
            <button className="btn ghost" disabled={busy} onClick={tap(() => go(home))}>返回</button>
            <button className="btn" disabled={busy || !isValidCode(text.trim())} onClick={submitRecover}>{busy ? '恢复中…' : '恢复'}</button>
          </div>
        </>
      )}
    </Modal>
  )
}

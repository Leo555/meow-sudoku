import { useState, type KeyboardEvent } from 'react'
import { NICK_MAX_LENGTH, isValidCode, isValidNick, maskPhone } from '../../shared/types'
import { AC, sfx } from '../audio/sfx'
import type { LoginResult } from '../account/useAccount'
import type { NickResult } from '../account/cloud'
import { nickErrorMessage } from '../account/messages'
import { Modal } from './Modal'
import { useToast } from './toastContext'

interface Props {
  /** gate：首次进入的账号门槛（可跳过）；settings：首页打开的账号设置 */
  mode: 'gate' | 'settings'
  world: number
  /** 手机号；null = 还没登录 */
  code: string | null
  nick: string | null
  onSetNick(nick: string): Promise<NickResult>
  onLogin(phone: string): Promise<LoginResult>
  /** gate：跳过；settings：关闭 */
  onClose(): void
}

type View = 'phone' | 'nick' | 'summary'

const tap = (fn: () => void) => () => { AC(); sfx.tap(); fn() }

export function AccountDialog({ mode, world, code, nick, onSetNick, onLogin, onClose }: Props) {
  const toast = useToast()
  // 先手机号、再昵称：没手机号 → 输手机号；有手机号没昵称（gate）→ 设昵称；否则看摘要
  const home: View = !code ? 'phone' : mode === 'gate' ? 'nick' : 'summary'
  const [view, setView] = useState<View>(home)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const go = (v: View) => { setText(''); setView(v) }

  const submitPhone = async () => {
    const v = text.trim()
    if (!isValidCode(v)) return toast('请输入 11 位手机号')
    setBusy(true)
    const r = await onLogin(v)
    setBusy(false)
    if (!r.ok) return toast('手机号格式不对')
    // 已有昵称：gate 模式下父组件会直接卸载本弹窗；没有昵称则继续设置昵称
    toast(r.nick ? `欢迎回来，${r.nick} 🐾` : '手机号已保存 ✨')
    go(r.nick ? 'summary' : 'nick')
  }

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

  const enter = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); fn() }
  }

  return (
    <Modal world={world}>
      {view === 'phone' && (
        <>
          <h2 style={{ marginTop: 14 }}>{mode === 'gate' ? '欢迎来到喵喵数独 🐾' : code ? '换手机号' : '输入手机号'}</h2>
          <p>先输入手机号，再起个昵称就能上排行榜啦<br />换设备用同一个手机号就能找回进度</p>
          <input
            className="input mono" autoFocus value={text} placeholder="11 位手机号"
            type="tel" inputMode="numeric" maxLength={11} spellCheck={false} autoComplete="tel"
            onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onKeyDown={enter(submitPhone)}
          />
          <p className="fine">
            手机号仅用于识别账号、同步进度，不会展示在排行榜上；暂不做短信验证，请只输入你自己的号码。
            {code && <>当前手机号 <b className="mono">{maskPhone(code)}</b>，换号后本机进度会换成新号的进度。</>}
          </p>
          <div className="row">
            {code ? (
              <button className="btn ghost" disabled={busy} onClick={tap(() => go('summary'))}>返回</button>
            ) : (
              <button className="btn ghost small" disabled={busy} onClick={tap(onClose)}>{mode === 'gate' ? '先玩一会儿' : '关闭'}</button>
            )}
            <button className="btn" disabled={busy || !isValidCode(text)} onClick={submitPhone}>{busy ? '确认中…' : '下一步'}</button>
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
            {mode === 'gate'
              ? <button className="btn ghost small" disabled={busy} onClick={tap(onClose)}>稍后再说</button>
              : <button className="btn ghost" disabled={busy} onClick={tap(() => go('summary'))}>返回</button>}
            <button className="btn" disabled={busy || !isValidNick(text.trim())} onClick={submitNick}>{busy ? '提交中…' : '确定'}</button>
          </div>
        </>
      )}

      {view === 'summary' && (
        <>
          <h2 style={{ marginTop: 14 }}>我的账号</h2>
          <div className="stat">
            {nick ? <span className="pill butter">🐱 {nick}</span> : <span className="pill lav">还没有昵称 · 不会上榜</span>}
          </div>
          <p style={{ marginBottom: 2 }}>我的手机号</p>
          <div className="codebox">{code ? maskPhone(code) : '未登录'}</div>
          <p className="fine">在别的设备输入同一个手机号就能找回进度。</p>
          <div className="row">
            <button className="btn small" onClick={tap(() => go('nick'))}>{nick ? '改昵称' : '设置昵称'}</button>
            <button className="btn ghost small" onClick={tap(() => go('phone'))}>换手机号</button>
          </div>
          <div className="row">
            <button className="btn ghost" onClick={tap(onClose)}>关闭</button>
          </div>
        </>
      )}
    </Modal>
  )
}

import type { NickError, PushError } from './cloud'

/** 秒数 → 「X 天 / X 小时 / X 分钟 / X 秒」 */
function fmtCooldown(sec: number): string {
  if (sec >= 86400) return `${Math.ceil(sec / 86400)} 天`
  if (sec >= 3600) return `${Math.ceil(sec / 3600)} 小时`
  if (sec >= 60) return `${Math.ceil(sec / 60)} 分钟`
  return `${Math.max(1, Math.ceil(sec))} 秒`
}

export function nickErrorMessage(err?: NickError, retryAfterSec?: number): string {
  switch (err) {
    case 'bad_nick': return '昵称需 1~12 个字，不能有空格开头结尾'
    case 'bad_code': return '账号异常，请刷新页面再试'
    case 'too_many_requests': return '操作太频繁啦，等一会儿再试'
    case 'nick_too_frequent':
      return retryAfterSec ? `昵称刚改过，${fmtCooldown(retryAfterSec)}后才能再改` : '昵称改得太频繁啦'
    case 'forbidden': return '请求被拦截了，刷新页面再试试'
    default: return '网络不太好，稍后再试试'
  }
}

/** 同步失败的提示；network 不提示（离线也能玩，之后会自动重试） */
export function pushErrorMessage(err: PushError): string | null {
  switch (err) {
    case 'too_many_requests': return '同步太频繁，稍后会自动重试'
    case 'ip_abuse': return '当前网络下同步的账号太多，进度暂时只保存在本机'
    case 'concurrent_play': return '检测到另一台设备正在使用这个编号，进度暂未同步'
    case 'unlock_delta_too_large': return '进度变化异常，已暂停同步'
    case 'forbidden': return '同步请求被拦截，刷新页面再试试'
    case 'bad_code': case 'bad_progress': return '账号数据异常，请刷新页面'
    default: return null
  }
}

import { useCallback, useEffect, useState } from 'react'
import { TOTAL } from './game/levels'

/**
 * 极简 hash 路由（vite base 为 './'，不依赖服务端 rewrite）：
 *   #/             首页
 *   #/levels       选关
 *   #/play/:level  游戏（level 从 1 开始，与界面「第 N 关」一致）
 *   #/rank         排行榜
 */
export type Route =
  | { name: 'home' }
  | { name: 'levels' }
  | { name: 'rank' }
  | { name: 'play'; level: number }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split(/[?#]/)[0].replace(/\/+$/, '')
  if (path === 'levels') return { name: 'levels' }
  if (path === 'rank') return { name: 'rank' }
  const m = /^play\/(\d{1,4})$/.exec(path)
  if (m) {
    const n = Number(m[1])
    if (n >= 1 && n <= TOTAL) return { name: 'play', level: n - 1 }
  }
  return { name: 'home' }
}

export const toPath = (r: Route): string => {
  switch (r.name) {
    case 'levels': return '#/levels'
    case 'rank': return '#/rank'
    case 'play': return `#/play/${r.level + 1}`
    default: return '#/'
  }
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash))

  useEffect(() => {
    const on = () => setRoute(parseRoute(location.hash))
    window.addEventListener('hashchange', on)
    window.addEventListener('popstate', on)
    return () => {
      window.removeEventListener('hashchange', on)
      window.removeEventListener('popstate', on)
    }
  }, [])

  /** replace=true 时不产生历史记录（用于重定向） */
  const navigate = useCallback((r: Route, replace = false) => {
    const next = toPath(r)
    if (replace) {
      history.replaceState(history.state, '', next)
      setRoute(parseRoute(next))
    } else if (location.hash !== next) {
      // 用 pushState 打上站内标记，back() 才能区分站内跳转和直接打开地址
      history.pushState({ meow: true }, '', next)
      setRoute(parseRoute(next))
    }
  }, [])

  /** 返回站内上一页；是直接打开链接进入的则回退到 fallback */
  const back = useCallback((fallback: Route = { name: 'home' }) => {
    if (history.state?.meow) history.back()
    else navigate(fallback, true)
  }, [navigate])

  return { route, navigate, back }
}

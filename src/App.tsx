import { useEffect, useState } from 'react'
import { useAccount } from './account/useAccount'
import { AccountDialog } from './components/AccountDialog'
import { Decor } from './components/Decor'
import { FxCanvas } from './components/FxCanvas'
import { ToastProvider } from './components/Toast'
import { useToast } from './components/toastContext'
import { TOTAL, isLevelLocked, worldOf } from './game/levels'
import { useSave } from './game/save'
import { Game } from './screens/Game/Game'
import { Home } from './screens/Home'
import { Leaderboard } from './screens/Leaderboard'
import { Levels } from './screens/Levels'
import { AC } from './audio/sfx'
import { useRoute } from './router'
import { startLoop } from './three/loop'

function AppInner() {
  const toast = useToast()
  const { save, recordWin, toggleSound, mergeRemote, replaceProgress } = useSave()
  const account = useAccount({ save, mergeRemote, replaceProgress, notify: toast })
  const { route, navigate } = useRoute()
  // run 每次开局 +1，作为 Game 的 key，保证"再玩一次"（同一关，hash 不变）也会重置
  const [run, setRun] = useState(0)
  const [accountOpen, setAccountOpen] = useState(false)
  const [gateSkipped, setGateSkipped] = useState(false)

  useEffect(() => { startLoop() }, [])

  const start = (level: number) => {
    AC()
    setRun((n) => n + 1)
    navigate({ name: 'play', level })
  }

  // 直接改地址栏跳到未解锁的关卡 → 退回选关页
  const locked = route.name === 'play' && isLevelLocked(route.level, save.unlocked)
  useEffect(() => {
    if (locked) navigate({ name: 'levels' }, true)
  }, [locked, navigate])

  const screen = route.name
  const cur = Math.min(save.unlocked, TOTAL - 1)
  // 启动拉取完成后仍没有手机号 / 昵称 → 弹账号门槛（本次启动可跳过，下次启动再提醒）
  const showGate = screen === 'home' && account.ready && !account.nick && !gateSkipped
  const dialog = {
    world: worldOf(cur),
    code: account.code,
    nick: account.nick,
    onSetNick: account.setNick,
    onLogin: account.login,
  }

  return (
    <>
      <Decor />
      {screen === 'home' && (
        <Home
          save={save}
          nick={account.nick}
          onStart={start}
          onLevels={() => navigate({ name: 'levels' })}
          onRank={() => navigate({ name: 'rank' })}
          onAccount={() => setAccountOpen(true)}
          onToggleSound={toggleSound}
        />
      )}
      {screen === 'levels' && <Levels save={save} onStart={start} onBack={() => navigate({ name: 'home' })} />}
      {screen === 'rank' && (
        <Leaderboard
          code={account.code}
          nick={account.nick}
          initialLevel={Math.max(cur - 1, 0)} // 默认看刚通关的那一关，而不是还没人通关的「当前关」
          onBack={() => navigate({ name: 'home' })}
          onAccount={() => setAccountOpen(true)}
        />
      )}
      {route.name === 'play' && !locked && (
        <Game key={`${route.level}-${run}`} level={route.level} onWin={recordWin} onStart={start} onExit={() => navigate({ name: 'levels' })} />
      )}
      <FxCanvas />

      {showGate && !accountOpen && <AccountDialog mode="gate" {...dialog} onClose={() => setGateSkipped(true)} />}
      {accountOpen && <AccountDialog mode="settings" {...dialog} onClose={() => setAccountOpen(false)} />}
    </>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  )
}

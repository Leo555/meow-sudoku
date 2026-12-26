import { useEffect, useState } from 'react'
import { Decor } from './components/Decor'
import { FxCanvas } from './components/FxCanvas'
import { ToastProvider } from './components/Toast'
import { useSave } from './game/save'
import { Game } from './screens/Game/Game'
import { Home } from './screens/Home'
import { Levels } from './screens/Levels'
import { AC } from './audio/sfx'
import { startLoop } from './three/loop'

type Screen = 'home' | 'levels' | 'game'

export default function App() {
  const { save, recordWin, toggleSound } = useSave()
  const [screen, setScreen] = useState<Screen>('home')
  // run 每次开局 +1，作为 Game 的 key，保证"再玩一次"也会重置
  const [run, setRun] = useState({ level: 0, n: 0 })

  useEffect(() => { startLoop() }, [])

  const start = (level: number) => {
    AC()
    setRun((r) => ({ level, n: r.n + 1 }))
    setScreen('game')
  }

  return (
    <ToastProvider>
      <Decor />
      {screen === 'home' && (
        <Home save={save} onStart={start} onLevels={() => setScreen('levels')} onToggleSound={toggleSound} />
      )}
      {screen === 'levels' && <Levels save={save} onStart={start} onBack={() => setScreen('home')} />}
      {screen === 'game' && (
        <Game key={`${run.level}-${run.n}`} level={run.level} onWin={recordWin} onStart={start} onExit={() => setScreen('levels')} />
      )}
      <FxCanvas />
    </ToastProvider>
  )
}

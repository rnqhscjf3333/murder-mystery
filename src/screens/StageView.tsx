import { useEffect, useState } from 'react'
import { remaining, type Timer } from '../lib/run.ts'
import type { StageState } from '../lib/sync.ts'
import { Fog } from './Effects.tsx'
import SceneView from './SceneView.tsx'

export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function useRemaining(timer: Timer | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!timer?.endsAt) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [timer?.endsAt])
  return timer ? remaining(timer, now) : 0
}

function PhaseView({ state }: { state: Extract<StageState, { kind: 'phase' }> }) {
  const left = useRemaining(state.timer)
  const urgent = state.timer.totalMs > 0 && left <= (state.turns ? 10_000 : 30_000)
  return (
    <div className={state.profiles ? 'stage-phase with-profiles' : 'stage-phase'}>
      {state.image && <img className="backdrop" src={state.image} alt="" />}
      <h1>{state.name}</h1>
      {state.profiles && (
        <div className={state.profiles.length > 5 ? 'profiles' : 'profiles few'} style={{ gridTemplateColumns: `repeat(${state.profiles.length > 5 ? 4 : state.profiles.length}, minmax(0, 1fr))` }}>
          {state.profiles.map((t) => (
            <article key={t.id}>
              <header>
                <img src={t.image} alt="" />
                <h2>{t.name}</h2>
              </header>
              <p>{t.info}</p>
            </article>
          ))}
        </div>
      )}
      {state.timer.totalMs > 0 && (
        <>
          {state.turns && (
            <p>
              발표 {state.turns.current} / {state.turns.count}
            </p>
          )}
          <div className={urgent ? 'time urgent' : 'time'}>{clock(left)}</div>
          <div className="bar">
            <div style={{ width: `${(left / state.timer.totalMs) * 100}%` }} />
          </div>
        </>
      )}
      <p>{state.guide}</p>
    </div>
  )
}

/** TV와 진행자 미리보기가 같이 쓰는 화면. 크기는 부모에 맞춰 늘고 준다. */
export default function StageView({ state }: { state: StageState }) {
  return (
    <div className="stage">
      {state.kind === 'idle' && <div className="center dim">곧 시작합니다</div>}
      {state.kind === 'title' && (
        <div className="center">
          <Fog />
          {state.cover && <img className="cover" src={state.cover} alt="" />}
          <h1>{state.title}</h1>
        </div>
      )}
      {state.kind === 'scene' && <SceneView state={state} />}
      {state.kind === 'phase' && <PhaseView state={state} key={state.key} />}
      {state.kind === 'waiting' && <div className="center pulse">진실이 밝혀집니다</div>}
      {state.kind === 'end' && (
        <div className="center">
          <h1>{state.title}</h1>
          <p className="dim">끝</p>
        </div>
      )}
    </div>
  )
}

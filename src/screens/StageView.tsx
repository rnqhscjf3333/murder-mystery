import { useEffect, useState } from 'react'
import { remaining, type Timer } from '../lib/run.ts'
import type { StageState } from '../lib/sync.ts'

function Typed({ text, typing }: { text: string; typing: boolean }) {
  const [count, setCount] = useState(typing ? 0 : text.length)
  useEffect(() => {
    if (!typing) return
    const id = setInterval(() => setCount((c) => Math.min(c + 1, text.length)), 35)
    return () => clearInterval(id)
  }, [text, typing])
  const shown = typing ? count : text.length
  // 아직 안 나온 글자도 자리를 차지하게 해서 줄이 밀리지 않게 한다.
  return (
    <>
      {text.slice(0, shown)}
      <span className="unseen">{text.slice(shown)}</span>
    </>
  )
}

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
  const urgent = state.timer.totalMs > 0 && left <= 30_000
  return (
    <div className="stage-phase">
      {state.image && <img className="backdrop" src={state.image} alt="" />}
      <h1>{state.name}</h1>
      {state.timer.totalMs > 0 && (
        <>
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
export default function StageView({ state, preview = false }: { state: StageState; preview?: boolean }) {
  return (
    <div className="stage">
      {state.kind === 'idle' && <div className="center dim">곧 시작합니다</div>}
      {state.kind === 'title' && (
        <div className="center">
          <h1>{state.title}</h1>
        </div>
      )}
      {state.kind === 'scene' && (
        <div className="stage-scene" key={state.key}>
          {state.image && <img src={state.image} alt="" />}
          {state.text && (
            <p className={state.text.length > 220 ? 'long' : ''}>
              <Typed text={state.text} typing={state.typing && !preview} />
            </p>
          )}
        </div>
      )}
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

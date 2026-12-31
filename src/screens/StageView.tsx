import { useEffect, useState } from 'react'
import { remaining, turnAt, type Timer } from '../lib/run.ts'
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
  const turn = state.turns && turnAt(left, state.turns.count, state.turns.ms)
  // 돌아가며 발표할 때는 지금 사람의 시간을 크게 보여준다.
  const shown = turn ? turn.left : left
  const total = state.turns ? state.turns.ms : state.timer.totalMs
  const urgent = total > 0 && shown <= (state.turns ? 10_000 : 30_000)
  return (
    <div className="stage-phase">
      {state.image && <img className="backdrop" src={state.image} alt="" />}
      <h1>{state.name}</h1>
      {state.timer.totalMs > 0 && (
        <>
          {turn && state.turns && (
            <p>
              발표 {turn.current} / {state.turns.count} · 전체 남은 시간 {clock(left)}
            </p>
          )}
          <div className={urgent ? 'time urgent' : 'time'}>{clock(shown)}</div>
          <div className="bar">
            <div style={{ width: `${Math.min(100, (shown / total) * 100)}%` }} />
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
          {!preview && <Fog />}
          <h1>{state.title}</h1>
        </div>
      )}
      {state.kind === 'scene' && <SceneView state={state} preview={preview} />}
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

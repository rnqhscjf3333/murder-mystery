import { useEffect, useRef, useState } from 'react'
import type { Route } from '../App.tsx'
import { addTime, buildSteps, clearProgress, loadProgress, newProgress, newTimer, pauseTimer, phaseMinutes, saveProgress, startTimer, turnAt, type Progress, type Step } from '../lib/run.ts'
import { chime, playEffects, tick } from '../lib/sound.ts'
import { getGame } from '../lib/store.ts'
import { openChannel, type Message, type StageState } from '../lib/sync.ts'
import type { Game } from '../lib/types.ts'
import StageView, { clock, useRemaining } from './StageView.tsx'

function toStage(game: Game, step: Step, progress: Progress, typing: boolean, replay = 0): StageState {
  switch (step.kind) {
    case 'title':
      return { kind: 'title', title: game.title }
    case 'scene':
      {
      const { id, text, image, focus, effects } = step.scene
      return { kind: 'scene', key: id, text, image, focus, effects, typing, replay }
    }
    case 'phase': {
      const { id, name, guide, image, minutes, scale } = step.phase
      const turns = scale === 'turns' && minutes > 0 ? { count: progress.players, ms: minutes * 60_000 } : undefined
      return { kind: 'phase', key: id, name, guide, image, turns, timer: progress.timer ?? newTimer(phaseMinutes(step.phase, progress.players)) }
    }
    case 'choose':
      return { kind: 'waiting' }
    case 'end':
      return { kind: 'end', title: game.title }
  }
}

const stepName = (step: Step) =>
  step.kind === 'title' ? '제목 화면'
  : step.kind === 'scene' ? step.label
  : step.kind === 'phase' ? step.phase.name
  : step.kind === 'choose' ? '엔딩 선택'
  : '끝'

export default function Play({ id, go }: { id: string; go: (r: Route) => void }) {
  const [game, setGame] = useState<Game>()
  const [progress, setProgress] = useState<Progress>(() => {
    const saved = loadProgress()
    return saved?.gameId === id ? saved : newProgress(id, saved?.players)
  })
  const [typing, setTyping] = useState(true)
  const [sound, setSound] = useState(true)
  const [replay, setReplay] = useState(0)
  const channel = useRef<BroadcastChannel>(null)
  const latest = useRef<StageState>({ kind: 'idle' })

  useEffect(() => {
    void getGame(id).then(setGame)
  }, [id])

  useEffect(() => {
    const c = openChannel()
    channel.current = c
    c.onmessage = (e: MessageEvent<Message>) => {
      if (e.data.type === 'hello') c.postMessage({ type: 'state', state: latest.current } satisfies Message)
    }
    return () => {
      c.postMessage({ type: 'state', state: { kind: 'idle' } } satisfies Message)
      c.close()
    }
  }, [])

  const steps = game ? buildSteps(game, progress.path) : []
  const index = Math.min(progress.index, Math.max(0, steps.length - 1))
  const step = steps[index]
  const state: StageState = game && step ? toStage(game, step, progress, typing, replay) : { kind: 'idle' }
  const timer = state.kind === 'phase' ? state.timer : null
  const left = useRemaining(timer)

  const stateJson = JSON.stringify(state)
  useEffect(() => {
    latest.current = JSON.parse(stateJson) as StageState
    channel.current?.postMessage({ type: 'state', state: latest.current } satisfies Message)
  }, [stateJson])

  useEffect(() => {
    if (game) saveProgress(progress)
  }, [game, progress])

  // 장면이 바뀌거나 다시 재생할 때 효과음
  const sceneKey = step?.kind === 'scene' ? step.scene.id : ''
  const effects = step?.kind === 'scene' ? step.scene.effects : undefined
  useEffect(() => {
    if (sceneKey && sound && effects) return playEffects(effects)
  }, [sceneKey, replay])

  const running = !!timer?.endsAt

  // 발표자가 바뀔 때 알림
  const turns = state.kind === 'phase' ? state.turns : undefined
  const speaker = turns && running ? turnAt(left, turns.count, turns.ms).current : 0
  const lastSpeaker = useRef(0)
  useEffect(() => {
    if (sound && speaker > 1 && lastSpeaker.current && speaker !== lastSpeaker.current) chime()
    lastSpeaker.current = speaker
  }, [speaker])

  // 마지막 10초는 초마다, 0초에는 종료음
  const second = Math.ceil(left / 1000)
  useEffect(() => {
    if (!running) return
    if (second === 0) {
      chime()
      setProgress((p) => (p.timer ? { ...p, timer: pauseTimer(p.timer) } : p))
    } else if (second <= 10) tick()
  }, [running, second])

  const move = (delta: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, index + delta))
    if (next !== index) setProgress({ ...progress, index: next, timer: null })
  }
  const choose = (depth: number, endingId: string) =>
    setProgress({ ...progress, path: [...progress.path.slice(0, depth), endingId], index: index + 1, timer: null })
  const toggle = () => {
    if (timer) setProgress({ ...progress, timer: timer.endsAt ? pauseTimer(timer) : startTimer(timer) })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!['ArrowRight', 'ArrowLeft', ' '].includes(e.key)) return
      e.preventDefault()
      if (e.repeat) return
      if (e.key === 'ArrowRight') move(1)
      else if (e.key === 'ArrowLeft') move(-1)
      else toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!game || !step) return <main className="page">불러오는 중…</main>

  const nextStep = steps[index + 1]

  return (
    <main className="page wide">
      <header>
        <button onClick={() => go({ name: 'library' })}>← 목록</button>
        <h2>{game.title}</h2>
        <label>
          인원{' '}
          <input
            type="number"
            min={1}
            max={20}
            value={progress.players}
            onChange={(e) => setProgress({ ...progress, players: Math.min(20, Math.max(1, Math.round(Number(e.target.value)) || 1)), timer: null })}
          />
        </label>
        <button className="primary" onClick={() => window.open(`${location.pathname}?view=stage`, 'mm-stage', 'width=1280,height=720')}>
          TV 화면 열기
        </button>
      </header>

      <div className="console">
        <section>
          <h3>지금 TV: {stepName(step)}</h3>
          <div className="preview">
            <StageView state={state} preview />
          </div>

          {timer && timer.totalMs > 0 && (
            <div className="controls">
              <strong>{clock(left)}</strong>
              <button className="primary" onClick={toggle}>{timer.endsAt ? '일시정지' : '타이머 시작'}</button>
              <button onClick={() => setProgress({ ...progress, timer: addTime(timer, -60_000) })}>-1분</button>
              <button onClick={() => setProgress({ ...progress, timer: addTime(timer, 60_000) })}>+1분</button>
              <button onClick={() => setProgress({ ...progress, timer: null })}>처음 시간으로</button>
            </div>
          )}

          {step.kind === 'choose' && (
            <div className="controls">
              <span>결과를 고르면 바로 TV에 나옵니다:</span>
              {step.options.map((e) => (
                <button key={e.id} className="primary" onClick={() => choose(step.depth, e.id)}>
                  {e.name}
                </button>
              ))}
            </div>
          )}

          {step.kind === 'end' && step.extras.length > 0 && (
            <div className="controls">
              <span>필요하면 더 보여주기:</span>
              {step.extras.map((e) => (
                <button key={e.id} onClick={() => choose(step.depth, e.id)}>
                  {e.name}
                </button>
              ))}
            </div>
          )}

          <div className="controls">
            <button disabled={index === 0} onClick={() => move(-1)}>← 이전</button>
            <button className="primary" disabled={!nextStep} onClick={() => move(1)}>다음 →</button>
            {step.kind === 'scene' && <button onClick={() => setReplay(replay + 1)}>연출 다시</button>}
            <label>
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> 효과음
            </label>
            <label>
              <input type="checkbox" checked={typing} onChange={(e) => setTyping(e.target.checked)} /> 글자 타이핑 효과
            </label>
          </div>
          <p className="dim">키보드: ← → 장면 이동, 스페이스 타이머 시작/정지</p>
        </section>

        <aside>
          <h3>다음: {nextStep ? stepName(nextStep) : '없음'}</h3>
          <div className="preview">
            {nextStep && <StageView state={toStage(game, nextStep, { ...progress, timer: null }, false)} preview />}
          </div>
          <button
            onClick={() => {
              if (!confirm('처음부터 다시 진행할까요?')) return
              clearProgress()
              setProgress(newProgress(id, progress.players))
            }}
          >
            처음부터
          </button>
        </aside>
      </div>
    </main>
  )
}

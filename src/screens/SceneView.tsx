import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { StageState } from '../lib/sync.ts'
import { FULL, type Focus, type Spot } from '../lib/types.ts'
import BoardView from './BoardView.tsx'
import { Blood, Fog, Lights } from './Effects.tsx'
import Layers from './Layers.tsx'
import Typed from './Typed.tsx'

type State = Extract<StageState, { kind: 'scene' }>

const SHAKE = [[0, 0], [-1.4, 0.8], [1.2, -1], [-0.9, -0.5], [0.7, 0.6], [-0.3, 0], [0, 0]].map(([x, y]) => ({
  transform: `translate(${x}%, ${y}%)`,
}))

/** 그림 위를 움직이는 카메라. 같은 그림이 이어지면 초점만 부드럽게 옮긴다. */
function Camera({ image, focus, spot }: { image: string; focus: Focus; spot?: Spot }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [natural, setNatural] = useState({ w: 0, h: 0 })

  useLayoutEffect(() => {
    const el = box.current!
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  let style: React.CSSProperties = { visibility: 'hidden' }
  if (natural.w && size.w) {
    const scale = Math.min(size.w / natural.w, size.h / natural.h) * focus.zoom
    const w = natural.w * scale
    const h = natural.h * scale
    // 화면보다 크면 가장자리에 빈틈이 생기지 않게, 작으면 가운데에 둔다.
    const place = (view: number, length: number, at: number) =>
      length <= view ? (view - length) / 2 : Math.min(0, Math.max(view - length, view / 2 - at * length))
    // 칸 하나를 보여줄 때는 그 칸이 화면 가운데에 오게 한다.
    const left = spot ? size.w / 2 - focus.x * w : place(size.w, w, focus.x)
    style = { width: w, height: h, transform: `translate(${left}px, ${place(size.h, h, focus.y)}px)` }
  }

  return (
    <div className="camera" ref={box}>
      <img className="ambient" src={image} alt="" />
      <img
        className="shot"
        src={image}
        alt=""
        style={style}
        onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      />
      {spot && (
        // 그림과 같은 자리에 겹쳐, 고른 칸 바깥만 어둡게 한다.
        <svg className="spot" style={style} viewBox="0 0 1 1" preserveAspectRatio="none">
          {/* 칸은 왼쪽부터 공개한다. 지나온 왼쪽은 어둡게, 아직 안 나온 오른쪽은 완전히 가린다. */}
          <path d={`M0 0L${spot[0]} 0L${spot[3]} 1L0 1Z`} />
          <path className="unseen" d={`M${spot[1]} 0L1 0L1 1L${spot[2]} 1Z`} />
        </svg>
      )}
    </div>
  )
}

export default function SceneView({ state }: { state: State }) {
  const effects = new Set(state.effects)
  const old = state.effects?.includes('old')
  const dark = state.effects?.includes('dark')
  const once = `${state.key}-${state.replay}`

  // 카메라를 새로 만들면 이동 효과가 끊기므로, 흔들림은 요소를 유지한 채 애니메이션만 다시 건다.
  const world = useRef<HTMLDivElement>(null)
  const shaking = effects.has('shake') || effects.has('blood')
  useEffect(() => {
    if (!shaking) return
    const animation = world.current!.animate(SHAKE, { duration: 700 })
    return () => animation.cancel()
  }, [once, shaking])
  const layers = [
    effects.has('blackout') && { id: 'blackout', node: <div className="fx blackout" /> },
    effects.has('fog') && { id: 'fog', node: <Fog /> },
    effects.has('lights') && { id: 'lights', node: <Lights /> },
    effects.has('heartbeat') && { id: 'heartbeat', node: <div className="fx heartbeat" /> },
    effects.has('lightning') && { id: `lightning-${once}`, node: <div className="fx lightning" /> },
    effects.has('blood') && { id: `blood-${once}`, node: <Blood /> },
  ].filter((l) => l !== false)

  return (
    <div className={['scene', state.board && 'diagram', state.spot && 'panels', (state.actors || state.speaker) && 'talk', old && 'old', dark && 'darkened'].filter(Boolean).join(' ')}>
      <div ref={world} className="world">
        {state.board && <BoardView board={state.board} cast={state.cast ?? []} />}
        {!state.board && state.image && (
          <Camera key={`${state.image.length}-${state.image.slice(-40)}`} image={state.image} focus={state.focus ?? FULL} spot={state.spot} />
        )}
        {state.actors && (
          <div className="actors">
            {state.actors.map((a, i) => (
              <img
                key={a.id}
                className={a.active ? 'actor active' : 'actor'}
                style={{ left: `${((i + 0.5) / state.actors!.length) * 100}%` }}
                src={a.image}
                alt=""
              />
            ))}
          </div>
        )}
      </div>
      <Layers items={layers} />
      {state.speaker && <div className="nametag">{state.speaker}</div>}
      {state.text && (
        <p key={`p${once}`} className={state.image || state.board ? 'caption' : 'caption alone'}>
          <span>
            <Typed text={state.text} typing={state.typing} />
          </span>
        </p>
      )}
    </div>
  )
}

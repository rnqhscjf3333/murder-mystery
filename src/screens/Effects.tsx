import { useState, type CSSProperties } from 'react'

const spread = (i: number, step: number) => (i * step) % 100

/** 뭉게뭉게 피어올랐다가 옅게 흐르는 안개 */
export function Fog() {
  return (
    <div className="fx fog">
      {Array.from({ length: 14 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${spread(i, 37) - 25}%`,
            top: `${spread(i, 53) - 20}%`,
            width: `${38 + spread(i, 7) / 4}cqw`,
            animationDelay: `${-spread(i, 13) / 10}s`,
            animationDuration: `${9 + (i % 5) * 2}s`,
          }}
        />
      ))}
    </div>
  )
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

// 위치·크기·속도를 매번 새로 뽑는다. 음수 delay로 첫 화면부터 흩어진 상태에서 시작한다.
const makeLights = () =>
  Array.from({ length: 34 }, () => {
    const duration = between(6, 14)
    return {
      left: `${between(0, 100)}%`,
      bottom: `${between(-5, 25)}%`,
      width: `${between(0.35, 0.95)}cqw`,
      animationDuration: `${duration}s`,
      animationDelay: `${-between(0, duration)}s`,
      '--drift': `${between(-7, 7)}cqw`,
    } as CSSProperties
  })

export function Lights() {
  const [lights] = useState(makeLights)
  return (
    <div className="fx lights">
      {lights.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  )
}

// 핏자국: [가로%, 세로%, 반지름] 큰 얼룩 둘레에 작은 방울을 흩뿌린다.
const SPLATS = [
  [13, 20, 9],
  [86, 72, 11],
  [72, 12, 4],
]

export function Blood() {
  return (
    <svg className="fx blood" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id="ragged" x="-50%" y="-50%" width="200%" height="200%">
          <feTurbulence baseFrequency="0.14" numOctaves="3" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="9" />
        </filter>
      </defs>
      <g filter="url(#ragged)">
        {SPLATS.map(([px, py, r], s) => {
          const cx = px * 1.6
          const cy = py * 0.9
          return (
            <g key={s} style={{ '--delay': `${s * 0.18}s` } as CSSProperties}>
              <circle cx={cx} cy={cy} r={r} />
              {Array.from({ length: 16 }, (_, i) => {
                const angle = i * 2.4 + s
                const far = r * (1.1 + (spread(i, 29) / 100) * 1.4)
                return <circle key={i} cx={cx + Math.cos(angle) * far} cy={cy + Math.sin(angle) * far} r={0.6 + (i % 4) * 0.55} />
              })}
              <rect x={cx - 0.8} y={cy} width={1.6} height={r * 2.6} rx={0.8} />
            </g>
          )
        })}
      </g>
    </svg>
  )
}

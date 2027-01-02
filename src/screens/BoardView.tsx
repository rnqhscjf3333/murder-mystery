import { useId } from 'react'
import type { Board, Token } from '../lib/types.ts'
import BoardIcon, { iconColor } from './BoardIcon.tsx'

const R = 6.5

/** 둘레 토큰은 타원 위에, center 토큰은 가운데에 나란히 놓는다. */
function layout(cast: Token[]) {
  const ring = cast.filter((t) => !t.center)
  const center = cast.filter((t) => t.center)
  return new Map<string, [number, number]>([
    ...ring.map((t, i): [string, [number, number]] => {
      // 맨 위·아래를 비워 두도록 반 칸 돌린다.
      const angle = ((i + 0.5) / ring.length) * Math.PI * 2 - Math.PI / 2
      return [t.id, [80 + 68 * Math.cos(angle), 32 + 24 * Math.sin(angle)]]
    }),
    ...center.map((t, i): [string, [number, number]] => [t.id, [80 + (i - (center.length - 1) / 2) * 28, 31]]),
  ])
}

export default function BoardView({ board, cast }: { board: Board; cast: Token[] }) {
  const id = useId()
  const at = layout(cast)
  const lit = board.lit && new Set(board.lit)

  return (
    <svg className="board" viewBox="0 0 160 68">
      <defs>
        <clipPath id={`${id}clip`}>
          <circle r={R} />
        </clipPath>
      </defs>

      {cast.map((t) => {
        const [x, y] = at.get(t.id)!
        const on = !lit || lit.has(t.id)
        return (
          <g key={t.id} transform={`translate(${x} ${y})`} className={on ? 'token' : 'token off'}>
            {lit?.has(t.id) && <circle r={R + 0.9} className="halo" />}
            <image href={t.image} x={-R} y={-R} width={R * 2} height={R * 2} clipPath={`url(#${id}clip)`} />
            <circle r={R} fill="none" stroke={lit?.has(t.id) ? '#ffd36b' : '#6d6a7a'} strokeWidth={lit?.has(t.id) ? 0.8 : 0.4} />
            <text y={R + 3.6}>{t.name}</text>
          </g>
        )
      })}

      {board.links?.map((link) => {
        const from = at.get(link.from)
        const to = at.get(link.to)
        if (!from || !to) return null
        const length = Math.hypot(to[0] - from[0], to[1] - from[1])
        const ux = (to[0] - from[0]) / length
        const uy = (to[1] - from[1]) / length
        const bend = link.bend ?? 5
        const [x1, y1] = [from[0] + ux * (R + 1), from[1] + uy * (R + 1)]
        const [x2, y2] = [to[0] - ux * (R + 2), to[1] - uy * (R + 2)]
        const [cx, cy] = [(x1 + x2) / 2 - uy * bend, (y1 + y2) / 2 + ux * bend]
        const color = link.icon ? iconColor(link.icon) : '#ffd36b'
        // 화살촉은 곡선 끝의 진행 방향을 따른다.
        const angle = (Math.atan2(y2 - cy, x2 - cx) * 180) / Math.PI
        return (
          <g key={`${link.from}-${link.to}-${link.icon}`} className="link">
            <path d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`} pathLength={1} fill="none" stroke={color} strokeWidth=".7" />
            <path className="head" d="M1.6 0L-1.8-1.7V1.7Z" fill={color} transform={`translate(${x2} ${y2}) rotate(${angle})`} />
            {link.icon && !link.plain && <BoardIcon icon={link.icon} x={(x1 + 2 * cx + x2) / 4} y={(y1 + 2 * cy + y2) / 4} />}
            {link.cut && <BoardIcon icon="cancel" x={(x1 + 2 * cx + x2) / 4 + 5} y={(y1 + 2 * cy + y2) / 4} r={2.8} />}
          </g>
        )
      })}

      {board.badges?.map((badge, i, all) => {
        const spot = at.get(badge.who)
        if (!spot) return null
        const nth = all.slice(0, i).filter((b) => b.who === badge.who).length
        return (
          <g key={`${badge.who}-${badge.icon}`} className="badge">
            <BoardIcon icon={badge.icon} x={spot[0] + R - nth * 6} y={spot[1] - R + 0.5} r={3} />
          </g>
        )
      })}

      {board.formula && (
        <g className="badge">
          {board.formula.map((part, i, all) => {
            const x = 80 + (i - (all.length - 1) / 2) * 7
            return part === '+' || part === '=' ? (
              <text key={i} x={x} y={55} className="sign">
                {part}
              </text>
            ) : (
              <BoardIcon key={i} icon={part} x={x} y={53} r={3.2} />
            )
          })}
        </g>
      )}
    </svg>
  )
}

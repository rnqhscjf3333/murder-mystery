import type { Icon } from '../lib/types.ts'

const flask = 'M-1.2-3.4h2.4M-.8-3.4v2L-2.8 2.2q-.4 1.2 .8 1.2h4q1.2 0 .8-1.2L.8-1.4v-2'
const heart = 'M0 2.6C-4.6-.4-2.600-4 0-1.6C2.6-4 4.600-.4 0 2.6Z'

// 색과 선 모양. 크기는 대략 가로세로 7
const ICONS: Record<Icon, { color: string; d: string; fill?: string }> = {
  love: { color: '#ff7aa8', d: `${flask}M0 2.4C-2.2 .9-1.2-.8 0 .3C1.2-.8 2.2 .9 0 2.4Z` },
  guard: { color: '#ffd36b', d: `${flask}M0-.2v2.6M-1.3 1.1h2.6` },
  drug: { color: '#b79cff', d: `${flask}M-.8 .4q.2-1 1-.9q1 .2 .6 1q-.8 .5-.8 1.1M0 2.4v.2` },
  heart: { color: '#ff7aa8', d: heart },
  knife: { color: '#ff5a5a', d: 'M3.2-3.2L-.8 .2L.4 1.4Q3 -.6 3.2-3.2ZM-1.6-.6L1.2 2.2M-.6 1.2L-3 3.4' },
  anger: { color: '#ff8a3d', d: 'M-3-1q2 0 2-2M3-1q-2 0-2-2M-3 1q2 0 2 2M3 1q-2 0-2 2' },
  wolf: { color: '#e8e4da', d: 'M-3-3.4L-1.4-1.4h2.8L3-3.4L3 .4L1 2.2L0 3.4L-1 2.2L-3 .4ZM-1.6 .2h.4M1.2 .2h.4' },
  nowolf: { color: '#8fd28f', d: 'M-2.2-2.4L-1-1h2L2.2-2.4V.6L0 2.6L-2.2 .6ZM-3.4 3.4L3.4-3.4' },
  moon: { color: '#f4ecd0', d: 'M1.6-3.2A3.4 3.4 0 1 0 1.6 3.2A4.2 4.2 0 0 1 1.6-3.2Z' },
  cancel: { color: '#ff5a5a', d: 'M-2.6-2.6L2.6 2.6M2.6-2.6L-2.6 2.6' },
  dead: { color: '#ff5a5a', d: 'M-2.6 .6Q-3-3.2 0-3.2T2.6 .6L1.4 1.2V3h-2.800V1.2ZM-1.3-.6h.2M1.1-.6h.2' },
  escape: { color: '#8fd2ff', d: 'M-3.2 0H2.4M0-2.4L2.6 0L0 2.4M-3.2-2.8v5.6' },
  money: { color: '#ffd36b', d: 'M0-3a3 3 0 1 0 .01 0M-1.6-1.2L-.8 1.4L0-.6L.8 1.4L1.6-1.2M-1.9 0h3.8' },
}

export const iconColor = (icon: Icon) => ICONS[icon].color

/** 어두운 원 위에 선 아이콘 */
export default function BoardIcon({ icon, x, y, r = 3.4 }: { icon: Icon; x: number; y: number; r?: number }) {
  const { color, d } = ICONS[icon]
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 4.4})`}>
      <circle r="4.4" fill="#0b0b10" stroke={color} strokeWidth=".4" />
      <path d={d} transform="scale(.8)" fill="none" stroke={color} strokeWidth=".65" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

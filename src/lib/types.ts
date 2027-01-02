import { unpack } from './pack.ts'

/** 그림에서 비출 지점(0~1)과 확대 배율. zoom 1이면 그림 전체 */
export type Focus = { x: number; y: number; zoom: number }
export const FULL: Focus = { x: 0.5, y: 0.5, zoom: 1 }

export const EFFECTS = {
  fog: '안개',
  old: '옛이야기 색감',
  lightning: '번개',
  blood: '핏자국',
  shake: '흔들림',
  lights: '축제 불빛',
  dark: '어둡게',
  heartbeat: '심장 박동',
  howl: '늑대 울음',
  sword: '칼소리',
} as const
export type Effect = keyof typeof EFFECTS

export type Scene = { id: string; text: string; image?: string; focus?: Focus; effects?: Effect[] }
/** fixed: 정한 시간 / player: 시간 × 인원수 / turns: 한 사람씩 돌아가며 정한 시간 */
export type Scale = 'fixed' | 'player' | 'turns'
export type Phase = { id: string; name: string; minutes: number; guide: string; image?: string; scale?: Scale }
/** next: 이 엔딩 뒤에 이어서 고를 분기 / extra: 다 끝난 뒤 원할 때만 보여주는 장면 */
export type Ending = { id: string; name: string; scenes: Scene[]; next?: string[]; extra?: boolean }
export type Game = { id: string; title: string; intro: Scene[]; phases: Phase[]; endings: Ending[] }

export const uid = () => Math.random().toString(36).slice(2, 10)

export const newScene = (image?: string): Scene => ({ id: uid(), text: '', image })
export const newPhase = (name = '새 단계', minutes = 10): Phase => ({ id: uid(), name, minutes, guide: '' })
export const newEnding = (name: string): Ending => ({ id: uid(), name, scenes: [newScene()] })

export const newGame = (): Game => ({
  id: uid(),
  title: '새 게임',
  intro: [newScene()],
  phases: [newPhase('자기소개', 5), newPhase('조사', 20), newPhase('토론', 15), newPhase('투표', 3)],
  endings: [newEnding('범인 검거 성공'), newEnding('범인 검거 실패')],
})

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const list = (v: unknown) => {
  if (!Array.isArray(v) || !v.every(isObj)) throw new Error('게임 파일 형식이 아닙니다.')
  return v
}
const image = (v: unknown) => (typeof v === 'string' && v.startsWith('data:image/') ? v : undefined)
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const focus = (v: unknown): Focus | undefined =>
  isObj(v) ? { x: num(v.x, 0, 1, 0.5), y: num(v.y, 0, 1, 0.5), zoom: num(v.zoom, 1, 4, 1) } : undefined
const effects = (v: unknown): Effect[] =>
  Array.isArray(v) ? v.filter((e): e is Effect => typeof e === 'string' && Object.hasOwn(EFFECTS, e)) : []
const scene = (s: Record<string, unknown>): Scene => ({
  id: uid(),
  text: str(s.text),
  image: image(s.image),
  focus: focus(s.focus),
  effects: effects(s.effects),
})

/** 불러온 파일 검사. 기존 게임을 덮어쓰지 않도록 id는 새로 만든다. */
export function parseGame(input: unknown): Game {
  const raw = unpack(input)
  if (!isObj(raw) || typeof raw.title !== 'string') throw new Error('게임 파일 형식이 아닙니다.')
  const endings = list(raw.endings)
  const ids = new Map(endings.map((e) => [str(e.id), uid()]))
  return {
    id: uid(),
    title: raw.title,
    intro: list(raw.intro).map(scene),
    phases: list(raw.phases).map((p) => ({
      id: uid(),
      name: str(p.name),
      minutes: Number(p.minutes) > 0 ? Number(p.minutes) : 0,
      guide: str(p.guide),
      image: image(p.image),
      scale: p.scale === 'player' || p.scale === 'turns' ? p.scale : 'fixed',
    })),
    endings: endings.map((e) => ({
      id: ids.get(str(e.id)) ?? uid(),
      name: str(e.name),
      scenes: list(e.scenes).map(scene),
      next: Array.isArray(e.next) ? e.next.flatMap((n) => ids.get(str(n)) ?? []) : [],
      extra: e.extra === true,
    })),
  }
}
